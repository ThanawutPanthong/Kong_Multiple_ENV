#!/bin/bash

# Get environment from environment variable or default to dev
echo "Initializing Kong for each environment"

# Wait for Kong to start
echo "Waiting for Kong Admin API to be available..."
until curl -s http://kong:8001/status > /dev/null; do
  echo "Waiting for Kong Admin API..."
  sleep 2
done

echo "Setting up Kong services and routes for environments..."

# Create services for each microservice
echo "Creating services..."

# Authentication Service For dev
echo "Creating authentication service: auth-service-dev..."
curl -v -X POST http://kong:8001/services \
  --data name=auth-service-dev \
  --data url=http://auth-service-dev:3000

# QC Service For dev
echo "Creating qc service: qc-service-dev..."
curl -v -X POST http://kong:8001/services \
  --data name=qc-service-dev \
  --data url=http://qc-service-dev:3001

# Rice Formula Service For dev
echo "Creating rice formula service: rice-formula-service-dev..."
curl -v -X POST http://kong:8001/services \
  --data name=rice-formula-service-dev \
  --data url=http://rice-formula-service-dev:3002

# Authentication Service For uat
echo "Creating authentication service: auth-service-uat..."
curl -v -X POST http://kong:8001/services \
  --data name=auth-service-uat \
  --data url=http://auth-service-uat:3000

# QC Service For uat
echo "Creating qc service: qc-service-uat..."
curl -v -X POST http://kong:8001/services \
  --data name=qc-service-uat \
  --data url=http://qc-service-uat:3001

# Rice Formula Service For uat
echo "Creating rice formula service: rice-formula-service-uat..."
curl -v -X POST http://kong:8001/services \
  --data name=rice-formula-service-uat \
  --data url=http://rice-formula-service-uat:3002

# Authentication Service For sit
echo "Creating authentication service: auth-service-sit..."
curl -v -X POST http://kong:8001/services \
  --data name=auth-service-sit \
  --data url=http://auth-service-sit:3000

# QC Service For sit
echo "Creating qc service: qc-service-sit..."
curl -v -X POST http://kong:8001/services \
  --data name=qc-service-sit \
  --data url=http://qc-service-sit:3001

# Rice Formula Service For sit
echo "Creating rice formula service: rice-formula-service-sit..."
curl -v -X POST http://kong:8001/services \
  --data name=rice-formula-service-sit \
  --data url=http://rice-formula-service-sit:3002

# Authentication Service For prd
echo "Creating authentication service: auth-service..."
curl -v -X POST http://kong:8001/services \
  --data name=auth-service \
  --data url=http://auth-service:3000

# QC Service For prd
echo "Creating qc service: qc-service..."
curl -v -X POST http://kong:8001/services \
  --data name=qc-service \
  --data url=http://qc-service:3001

# Rice Formula Service For prd
echo "Creating rice formula service: rice-formula-service..."
curl -v -X POST http://kong:8001/services \
  --data name=rice-formula-service \
  --data url=http://rice-formula-service:3002

# Create routes
echo "Creating routes for each environment"

# Authentication Service Route for dev
echo "Creating authentication service route..."
curl -v -X POST http://kong:8001/services/auth-service-dev/routes \
  --data name=auth-service-route-dev \
  --data paths[]=/dev/auth-service \
  --data strip_path=true

# QC Service Route for dev
echo "Creating qc service route..."
curl -v -X POST http://kong:8001/services/qc-service-dev/routes \
  --data name=qc-service-route-dev \
  --data paths[]=/dev/qc-service \
  --data strip_path=true

# Rice Formula Service Route for dev
echo "Creating rice formula service route..."
curl -v -X POST http://kong:8001/services/rice-formula-service-dev/routes \
  --data name=rice-formula-service-route-dev \
  --data paths[]=/dev/rice-formula-service \
  --data strip_path=true

# Authentication Service Route for uat
echo "Creating authentication service route..."
curl -v -X POST http://kong:8001/services/auth-service-uat/routes \
  --data name=auth-service-route-uat \
  --data paths[]=/uat/auth-service \
  --data strip_path=true

# QC Service Route for uat
echo "Creating qc service route..."
curl -v -X POST http://kong:8001/services/qc-service-uat/routes \
  --data name=qc-service-route-uat \
  --data paths[]=/uat/qc-service \
  --data strip_path=true

# Rice Formula Service Route for uat
echo "Creating rice formula service route..."
curl -v -X POST http://kong:8001/services/rice-formula-service-uat/routes \
  --data name=rice-formula-service-route-uat \
  --data paths[]=/uat/rice-formula-service \
  --data strip_path=true

# Authentication Service Route for sit
echo "Creating authentication service route..."
curl -v -X POST http://kong:8001/services/auth-service-sit/routes \
  --data name=auth-service-route-sit \
  --data paths[]=/sit/auth-service \
  --data strip_path=true

# QC Route for sit
echo "Creating qc service route..."
curl -v -X POST http://kong:8001/services/qc-service-sit/routes \
  --data name=qc-service-route-sit \
  --data paths[]=/sit/qc-service \
  --data strip_path=true

# Rice Formula Service Route for sit
echo "Creating rice formula service route..."
curl -v -X POST http://kong:8001/services/rice-formula-service-sit/routes \
  --data name=rice-formula-service-route-sit \
  --data paths[]=/sit/rice-formula-service \
  --data strip_path=true

# Authentication Service Route for prd
echo "Creating authentication service route..."
curl -v -X POST http://kong:8001/services/auth-service/routes \
  --data name=auth-service-route \
  --data paths[]=/auth-service \
  --data strip_path=true

# QC Service Route for prd
echo "Creating qc service route..."
curl -v -X POST http://kong:8001/services/qc-service/routes \
  --data name=qc-service-route \
  --data paths[]=/qc-service \
  --data strip_path=true

# Rice Formula Service Route for prd
echo "Creating rice formula service route..."
curl -v -X POST http://kong:8001/services/rice-formula-service/routes \
  --data name=rice-formula-service-route \
  --data paths[]=/rice-formula-service \
  --data strip_path=true

# Enable JWT Auth Validator plugin for ALL services
echo "Enabling JWT Auth Validator plugin for all services in each environment"

# For auth-service-dev - ทุก request จะผ่าน validate
echo "Applying plugin to auth-service-dev..."
curl -v -X POST http://kong:8001/services/auth-service-dev/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-dev:3000/auth/validate

# For qc-service-dev
echo "Applying plugin to qc-service-dev..."
curl -v -X POST http://kong:8001/services/qc-service-dev/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-dev:3000/auth/validate

# For rice-formula-service-dev
echo "Applying plugin to rice-formula-service-dev..."
curl -v -X POST http://kong:8001/services/rice-formula-service-dev/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-dev:3000/auth/validate

# For auth-service-uat - ทุก request จะผ่าน validate
echo "Applying plugin to auth-service-uat..."
curl -v -X POST http://kong:8001/services/auth-service-uat/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-uat:3000/auth/validate

# For qc-service-uat
echo "Applying plugin to qc-service-uat..."
curl -v -X POST http://kong:8001/services/qc-service-uat/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-uat:3000/auth/validate

# For rice-formula-service-uat
echo "Applying plugin to rice-formula-service-uat..."
curl -v -X POST http://kong:8001/services/rice-formula-service-uat/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-uat:3000/auth/validate

# For auth-service-sit - ทุก request จะผ่าน validate
echo "Applying plugin to auth-service-sit..."
curl -v -X POST http://kong:8001/services/auth-service-sit/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-sit:3000/auth/validate

# For qc-service-sit
echo "Applying plugin to qc-service-sit..."
curl -v -X POST http://kong:8001/services/qc-service-sit/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-sit:3000/auth/validate

# For rice-formula-service-sit
echo "Applying plugin to rice-formula-service-sit..."
curl -v -X POST http://kong:8001/services/rice-formula-service-sit/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service-sit:3000/auth/validate

# For auth-service-prd - ทุก request จะผ่าน validate
echo "Applying plugin to auth-service..."
curl -v -X POST http://kong:8001/services/auth-service/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service:3000/auth/validate

# For qc-service
echo "Applying plugin to qc-service..."
curl -v -X POST http://kong:8001/services/qc-service/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service:3000/auth/validate

# For rice-formula-service
echo "Applying plugin to rice-formula-service..."
curl -v -X POST http://kong:8001/services/rice-formula-service/plugins \
  --data name=jwt-auth-validator \
  --data config.path_validate=http://auth-service:3000/auth/validate

echo "Kong initialization completed for each environment"