# Kong Custom Plugin: JWT Auth Validator
## Analysis Documentation

### Overview
Plugin สำหรับ validate JWT access token และตรวจสอบ permission ACL โดยส่งข้อมูลไปยัง Authentication Service เพื่อทำการยืนยันสิทธิ์ก่อนที่จะส่ง request ไปยัง microservice ปลายทาง

---

## 1. Input (Parameters)

### 1.1 Plugin Configuration
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path_validate` | string | Yes | URL ของ Authentication Service ที่ใช้ในการ validate token และ permission |

**ตัวอย่าง:**
```json
{
  "path_validate": "http://authentication:3000/auth/validate"
}
```

### 1.2 Request Input (จาก Client)
Plugin จะรับข้อมูลจาก incoming request ดังนี้:

#### Headers
- **`authorization`**: Bearer token สำหรับการยืนยันตัวตน
- **`content-type`**: ประเภทของข้อมูลที่ส่งมา

#### Request Information
- **Method**: HTTP method (GET, POST, PUT, DELETE, etc.)
- **Path**: Request path ที่ client เรียกมา
- **Body**: Request body (ถ้ามี)

#### Kong Context
- **Service Name**: ชื่อของ service ที่ Kong route ไป
- **Original URI**: URI เดิมของ request
- **Prefix**: Path prefix จาก Kong routing

---

## 2. Step Processing Logic

### Step 1: Extract Request Information
```lua
local authorization = ngx.req.get_headers()["authorization"]
local request_path = kong.request.get_path()
local request_method = kong.request.get_method()
local service_name = kong.router.get_service() and kong.router.get_service().name or "unknown"
local original_uri = kong.request.get_forwarded_path() or request_path
local prefix = kong.request.get_forwarded_prefix()
local raw_body = kong.request.get_raw_body()
local content_type = kong.request.get_header("content-type")
```

**รายละเอียด:**
- ดึง authorization header (JWT token)
- ดึงข้อมูล path, method ของ request
- ดึงชื่อ service ที่ Kong จะ route ไป
- ดึง request body (ถ้ามี)

### Step 2: Prepare Authentication Request
```lua
local auth_headers = {
  ["authorization"] = authorization or "",
  ["x-original-path"] = request_path,
  ["x-original-method"] = request_method,
  ["x-service-name"] = service_name,
  ["x-original-uri"] = original_uri,
  ["content-type"] = content_type or "application/json"
}

local auth_request = {
  method = "POST",
  headers = auth_headers,
  ssl_verify = false,
  body = raw_body and #raw_body > 0 ? raw_body : "{}"
}
```

**รายละเอียด:**
- สร้าง headers พิเศษสำหรับส่งไปยัง Authentication Service
- เพิ่มข้อมูล context เช่น original path, method, service name
- เตรียม request body (หากไม่มีจะส่ง empty JSON `{}`)

### Step 3: Send Request to Authentication Service
```lua
local client = http.new()
local res, err = client:request_uri(path_validate, auth_request)
```

**รายละเอียด:**
- สร้าง HTTP client
- ส่ง POST request ไปยัง Authentication Service
- รอรับ response

### Step 4: Handle Authentication Service Response

#### Case 4.1: Service Unavailable (Error or No Response)
```lua
if err or not res then
  return kong.response.exit(503, { message = "Authentication service unavailable" })
end
```
**ผลลัพธ์:** HTTP 503 - Service Unavailable

#### Case 4.2: Success (HTTP 200)
```lua
if res.status == 200 then
  local user_data = cjson.decode(res.body)
  
  -- Set headers to upstream service
  if user_data.id then
    kong.service.request.set_header("X-Consumer-ID", tostring(user_data.id))
    kong.service.request.set_header("X-Consumer-Username", user_data.username or "")
  end
  kong.service.request.set_header("X-Original-Path", request_path)
  kong.service.request.set_header("X-Service-Name", service_name)
  
  return -- Allow request to continue
end
```
**รายละเอียด:**
- Parse user data จาก response
- เพิ่ม headers สำหรับ upstream service:
  - `X-Consumer-ID`: User ID
  - `X-Consumer-Username`: Username
  - `X-Original-Path`: Path เดิม
  - `X-Service-Name`: Service name
- อนุญาตให้ request ผ่านไปยัง microservice

#### Case 4.3: Unauthorized (HTTP 401)
```lua
elseif res.status == 401 then
  local error_data = cjson.decode(res.body) or { message = "Unauthorized" }
  return kong.response.exit(401, error_data)
end
```
**ผลลัพธ์:** HTTP 401 - Unauthorized (Token ไม่ถูกต้องหรือหมดอายุ)

#### Case 4.4: Forbidden (HTTP 403)
```lua
elseif res.status == 403 then
  local error_data = cjson.decode(res.body) or { message = "Forbidden" }
  return kong.response.exit(403, error_data)
end
```
**ผลลัพธ์:** HTTP 403 - Forbidden (ไม่มีสิทธิ์เข้าถึง resource นี้)

#### Case 4.5: Other Error
```lua
else
  return kong.response.exit(500, { message = "Authentication service error" })
end
```
**ผลลัพธ์:** HTTP 500 - Internal Server Error

---

## 3. Output to Microservice

เมื่อ authentication และ authorization ผ่านแล้ว (HTTP 200) Kong จะส่ง request ไปยัง microservice ปลายทางพร้อมกับ **headers เพิ่มเติม** ดังนี้:

### Added Headers

| Header Name | Description | Example Value |
|-------------|-------------|---------------|
| `X-Consumer-ID` | User ID ของผู้ใช้ที่ผ่านการยืนยันตัวตน | `"123"` |
| `X-Consumer-Username` | Username ของผู้ใช้ | `"john.doe"` |
| `X-Original-Path` | Path เดิมที่ client request มา | `"/api/bookings"` |
| `X-Service-Name` | ชื่อ service ที่ Kong route ไป | `"qc-service"` |

### Original Request Data
นอกจาก headers ที่เพิ่มเข้ามา microservice จะได้รับข้อมูลเดิมทั้งหมดจาก client:
- **Method**: HTTP method เดิม (GET, POST, etc.)
- **Path**: Path เดิม
- **Headers**: Headers เดิมทั้งหมด (รวม authorization)
- **Body**: Request body เดิม (ถ้ามี)
- **Query Parameters**: Query parameters เดิม

### ตัวอย่าง Request ที่ Microservice จะได้รับ

#### Original Client Request:
```http
POST /api/bookings HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "date": "2025-12-15",
  "time": "14:00"
}
```

#### Request to Microservice (After Kong Plugin):
```http
POST /api/bookings HTTP/1.1
Host: qc-service:3001
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
X-Consumer-ID: 123
X-Consumer-Username: john.doe
X-Original-Path: /api/bookings
X-Service-Name: qc-service

{
  "date": "2025-12-15",
  "time": "14:00"
}
```

---

## Flow Diagram

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ 1. Send Request
       │    - Authorization: Bearer <token>
       │    - Method, Path, Body
       ▼
┌─────────────────────────────────────────┐
│         Kong Gateway                     │
│  ┌───────────────────────────────────┐  │
│  │   JWT Auth Validator Plugin       │  │
│  │                                   │  │
│  │  2. Extract Request Info          │  │
│  │     - Token, Path, Method         │  │
│  │     - Service Name, Body          │  │
│  │                                   │  │
│  │  3. Prepare Auth Request          │  │
│  │     - Add X-Original-* headers    │  │
│  │                                   │  │
│  └──────────┬────────────────────────┘  │
└─────────────┼───────────────────────────┘
              │ 4. POST to Auth Service
              ▼
┌──────────────────────────────┐
│  Authentication Service      │
│                              │
│  - Validate JWT Token        │
│  - Check Permissions (ACL)   │
│  - Return User Data          │
└──────────────┬───────────────┘
               │ 5. Response
               │    200: OK (user data)
               │    401: Unauthorized
               │    403: Forbidden
               ▼
┌─────────────────────────────────────────┐
│         Kong Gateway                     │
│  ┌───────────────────────────────────┐  │
│  │   JWT Auth Validator Plugin       │  │
│  │                                   │  │
│  │  6. Process Response              │  │
│  │                                   │  │
│  │  IF 200:                          │  │
│  │    - Add X-Consumer-* headers     │  │
│  │    - Forward to microservice      │  │
│  │                                   │  │
│  │  IF 401/403/5xx:                  │  │
│  │    - Return error to client       │  │
│  │                                   │  │
│  └──────────┬────────────────────────┘  │
└─────────────┼───────────────────────────┘
              │ 7. Forward (if authorized)
              ▼
┌──────────────────────────────┐
│     Microservice             │
│  (qc-service, rice-formula)  │
│                              │
│  Receives:                   │
│  - Original request          │
│  - X-Consumer-ID             │
│  - X-Consumer-Username       │
│  - X-Original-Path           │
│  - X-Service-Name            │
└──────────────┬───────────────┘
               │ 8. Process & Response
               ▼
┌─────────────┐
│   Client    │
└─────────────┘
```

---

## Response Status Codes Summary

| Status Code | Description | Cause |
|-------------|-------------|-------|
| **200** | Success | Token valid และมีสิทธิ์เข้าถึง resource - request ถูกส่งต่อไปยัง microservice |
| **401** | Unauthorized | Token ไม่ถูกต้อง, หมดอายุ, หรือไม่มี token |
| **403** | Forbidden | Token ถูกต้องแต่ไม่มีสิทธิ์เข้าถึง resource นี้ (ACL ไม่ผ่าน) |
| **500** | Internal Server Error | Auth service response parsing error หรือ unknown error |
| **503** | Service Unavailable | ไม่สามารถเชื่อมต่อกับ Authentication Service ได้ |

---

## Key Features

1. **Centralized Authentication**: ส่ง validation ไปยัง Authentication Service แบบรวมศูนย์
2. **Context Forwarding**: ส่งข้อมูล context ที่สำคัญไปให้ Auth Service ตัดสินใจ
3. **User Info Injection**: เพิ่มข้อมูล user ให้กับ microservice โดยอัตโนมัติ
4. **Body Forwarding**: ส่ง request body ไปด้วยเพื่อให้ Auth Service สามารถตรวจสอบข้อมูลใน body ได้
5. **Error Handling**: จัดการ error cases ครบถ้วน พร้อม logging

---

## Security Considerations

1. **SSL Verification**: ปัจจุบันปิดการตรวจสอบ SSL (`ssl_verify = false`) - ควรเปิดใน production
2. **Token Security**: Token ถูกส่งผ่านไปยัง microservice - microservice ไม่ต้อง validate ซ้ำ
3. **Service-to-Service**: การสื่อสารระหว่าง Kong กับ Auth Service ควรอยู่ใน private network

---

## Configuration Example

```yaml
# In Kong configuration
plugins:
  - name: jwt-auth-validator
    config:
      path_validate: "http://authentication:3000/auth/validate"
```

---

## Dependencies

- **resty.http**: HTTP client library
- **cjson.safe**: JSON encoding/decoding
- **Kong PDK**: Kong Plugin Development Kit

---

## Performance Notes

- Plugin มี PRIORITY = 1000 (ทำงานก่อน plugins ส่วนใหญ่)
- ทุก request จะมีการเรียก Authentication Service (network overhead)
- Response time ขึ้นอยู่กับความเร็วของ Authentication Service

---

*Document Version: 1.0.0*  
*Last Updated: December 12, 2025*
