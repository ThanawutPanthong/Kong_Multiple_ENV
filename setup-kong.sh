#!/bin/bash

echo "Setting up Kong Multi-Environment Gateway..."

# Stop and remove existing containers
echo "Cleaning up existing containers..."
docker compose down -v

# Build and start all services
echo "Building and starting services..."
docker compose up -d --build

# Wait for Kong to be healthy
echo "Waiting for Kong to be ready..."
sleep 30

# Run Kong initialization manually if the service fails
echo "Checking Kong initialization..."
docker compose logs kong-init

# If init service failed, run manually
if [ $? -ne 0 ]; then
    echo "Running Kong initialization manually..."
    docker exec kong /usr/local/share/lua/5.1/kong/plugins/init-kong.sh
fi

echo "Setup complete!"
echo "Kong Gateway: http://localhost:8000"
echo "Kong Admin API: http://localhost:8001"
echo "Kong Manager: http://localhost:8002"

# Show available services
echo ""
echo "Available services:"
curl -s http://localhost:8001/services | jq '.data[].name' 2>/dev/null || echo "Services will be available shortly..."