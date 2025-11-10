return {
    PRIORITY = 1000,
    VERSION = "1.0.0",
    handler = require "kong.plugins.jwt-auth-validator.handler",
    schema = require "kong.plugins.jwt-auth-validator.schema",
  }