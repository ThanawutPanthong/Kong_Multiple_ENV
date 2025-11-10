# Kong Gateway Learning Project

## Overview
โปรเจคนี้เป็นการศึกษาการใช้งาน Kong Gateway กับ Microservices Architecture โดยใช้ JWT Authentication และ Custom Plugin

## Architecture
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Client/App    │───▶│   Kong Gateway   │───▶│  Microservices  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                              │                          │
                              ▼                          ▼
                    ┌──────────────────┐    ┌─────────────────┐
                    │ Kong Database    │    │ Shared Database │
                    │ (PostgreSQL)     │    │ (PostgreSQL)    │
                    └──────────────────┘    └─────────────────┘
```

## Services
- **Authentication Service** (Port 3000): JWT token generation และ validation
- **Test Service** (Port 3001): Protected service ที่ต้อง JWT
- **Test2 Service** (Port 3002): Protected service ที่ต้อง JWT
- **Kong Gateway** (Port 8000): API Gateway และ reverse proxy
- **Kong Admin API** (Port 8001): Kong management API
- **Kong Manager** (Port 8002): Kong web-based GUI

## Quick Start
```bash
# เริ่มต้นระบบทั้งหมด
chmod +x setup-kong.sh
./setup-kong.sh

# หรือใช้ docker-compose โดยตรง
docker compose up -d
```

## Testing the System

### 1. Get Authentication Token
```bash
curl -X POST http://localhost:8000/authen-service/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"john","password":"changeme"}'
```

### 2. Access Protected Services
```bash
# Replace YOUR_TOKEN with the token from step 1
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/test-service

curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/test2-service
```

### 3. Test Without Token (Should fail)
```bash
curl http://localhost:8000/test-service
# Expected: 401 Unauthorized
```

## Kong Features Demonstrated

### 1. Services & Routes
- Service discovery และ load balancing
- Path-based routing
- Strip path configuration

### 2. Custom Plugin (JWT Auth Validator)
- Custom authentication logic
- Whitelist paths
- Integration กับ authentication service

### 3. Admin API
```bash
# List all services
curl http://localhost:8001/services

# List all routes
curl http://localhost:8001/routes

# List all plugins
curl http://localhost:8001/plugins
```

### 4. Network Security
- Internal network isolation
- External DMZ network
- Service-to-service communication security

## Database Schema
```sql
-- Users table for authentication
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Default Users
- Username: `john`, Password: `changeme`
- Username: `maria`, Password: `guess`

## Learning Objectives
1. **Kong Gateway Fundamentals**
   - Services and Routes configuration
   - Plugin architecture
   - Admin API usage

2. **Microservices Patterns**
   - Service discovery
   - API Gateway pattern
   - Authentication and authorization

3. **Security Best Practices**
   - JWT authentication
   - Network segmentation
   - Custom security plugins

4. **DevOps Practices**
   - Container orchestration
   - Infrastructure as code
   - Health checks and monitoring

## Troubleshooting

### Check Service Health
```bash
# Kong status
curl http://localhost:8001/status

# Check containers
docker compose ps

# View logs
docker compose logs kong
docker compose logs authen-service
```

### Common Issues
1. **Port conflicts**: Make sure ports 8000-8002, 5432-5433 are available
2. **Database connection**: Wait for databases to be ready before Kong starts
3. **Plugin loading**: Check Kong logs for plugin loading errors

## Next Steps for Learning
1. Add rate limiting plugins
2. Implement CORS handling
3. Add request/response transformation
4. Set up monitoring with Prometheus
5. Implement circuit breaker pattern
6. Add API versioning
7. Set up SSL/TLS termination

## Useful Commands
```bash
# Restart specific service
docker compose restart kong

# View Kong configuration
docker exec kong kong config

# Check plugin status
curl http://localhost:8001/plugins

# Monitor real-time logs
docker compose logs -f kong
```