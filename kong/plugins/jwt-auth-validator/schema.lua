local typedefs = require "kong.db.schema.typedefs"

return {
  name = "jwt-auth-validator",
  fields = {
    { consumer = typedefs.no_consumer },
    { protocols = typedefs.protocols_http },
    { config = {
        type = "record",
        fields = {  
          { path_validate = { type = "string", required = true  } },
        },
      },
    },
  },
}