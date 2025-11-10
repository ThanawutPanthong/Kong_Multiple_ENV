local http = require "resty.http"
local cjson = require "cjson.safe"

local JwtAuthValidator = {
  PRIORITY = 1000,
  VERSION = "1.0.0"
}

function JwtAuthValidator:access(conf)
  local authorization = ngx.req.get_headers()["authorization"] 

    local path_validate = conf.path_validate

    kong.log.debug("Path validation URL: ", path_validate)
  
  -- Get original request information
  local request_path = kong.request.get_path()
  local request_method = kong.request.get_method()
  local service_name = kong.router.get_service() and kong.router.get_service().name or "unknown"
  local original_uri = kong.request.get_forwarded_path() or request_path
  local prefix = kong.request.get_forwarded_prefix()
  
  kong.log.debug("Processing request: ", request_method, " ", request_path, " for service: ", service_name," prefix: ", prefix)
  
  -- Read request body if exists
  local raw_body = kong.request.get_raw_body()
  local content_type = kong.request.get_header("content-type")
  
  -- Prepare headers for auth service
  local auth_headers = {
    ["authorization"] = authorization or "",
    ["x-original-path"] = request_path,
    ["x-original-method"] = request_method,
    ["x-service-name"] = service_name,
    ["x-original-uri"] = original_uri,
    ["content-type"] = content_type or "application/json"
  }
  
  -- Prepare request to authentication service
  local auth_request = {
    method = "POST", -- Change to POST to send body
    headers = auth_headers,
    ssl_verify = false
  }
  
  -- Add body if present
  if raw_body and #raw_body > 0 then
    auth_request.body = raw_body
    kong.log.debug("Sending body to auth service: ", raw_body)
  else
    -- Send empty JSON object if no body
    auth_request.body = "{}"
  end
  
  -- Send request to authentication service
  local client = http.new()
  local res, err = client:request_uri(path_validate, auth_request)
  
  if err or not res then
    kong.log.err("Failed to reach authentication service: ", err)
    return kong.response.exit(503, { message = "Authentication service unavailable" })
  end
  
  -- Check response status
  if res.status == 200 then
    -- Authentication/bypass successful
    local user_data, parse_err = cjson.decode(res.body)
    
    if user_data and not parse_err then
      -- Set user information in headers for upstream services (if user exists)
      if user_data.id then
        kong.service.request.set_header("X-Consumer-ID", tostring(user_data.id))
        kong.service.request.set_header("X-Consumer-Username", user_data.username or "")
      end
      kong.service.request.set_header("X-Original-Path", request_path)
      kong.service.request.set_header("X-Service-Name", service_name)
      
      kong.log.debug("Request authorized for path: ", request_path)
      return -- Allow request to continue
    else
      kong.log.err("Failed to parse auth service response")
      return kong.response.exit(500, { message = "Internal server error" })
    end
  elseif res.status == 401 then
    -- Authentication failed
    local error_data = cjson.decode(res.body) or { message = "Unauthorized" }
    return kong.response.exit(401, error_data)
  elseif res.status == 403 then
    -- Forbidden
    local error_data = cjson.decode(res.body) or { message = "Forbidden" }
    return kong.response.exit(403, error_data)
  else
    -- Other error
    kong.log.err("Authentication service returned status: ", res.status)
    return kong.response.exit(500, { message = "Authentication service error" })
  end
end

return JwtAuthValidator