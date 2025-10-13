#!/bin/bash

echo "Testing login..."
response=$(curl -s -w "\n%{http_code}" -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "student@sia.com", "password": "student123"}')

echo "Response: $response"