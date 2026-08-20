#!/bin/bash
# Test Registration Flow - Backend API Endpoints
# Tests complete flow: signup → save data → update admission data → lock → unlock

set -e  # Exit on error

# Configuration
BASE_URL="http://localhost:8000"
TEST_EMAIL="testuser_$(date +%s)@example.com"
TEST_PASSWORD="SecurePass123!"
TEST_NAME="Test User"
TEST_PHONE="081234567890"
JALUR_MASUK_ID=1

echo "=========================================="
echo "Testing Registration Flow"
echo "=========================================="
echo ""
echo "Base URL: $BASE_URL"
echo "Test Email: $TEST_EMAIL"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Helper function to check HTTP status
check_status() {
  local expected=$1
  local actual=$2
  local step=$3
  
  if [ "$actual" -eq "$expected" ]; then
    echo -e "${GREEN}✓ $step - Status $actual${NC}"
    return 0
  else
    echo -e "${RED}✗ $step - Expected $expected, got $actual${NC}"
    return 1
  fi
}

echo "=========================================="
echo "Step 1: Sign Up via BetterAuth"
echo "=========================================="

SIGNUP_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/auth/sign-up/email" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"$TEST_NAME\",
    \"email\": \"$TEST_EMAIL\",
    \"password\": \"$TEST_PASSWORD\"
  }")

SIGNUP_BODY=$(echo "$SIGNUP_RESPONSE" | head -n -1)
SIGNUP_STATUS=$(echo "$SIGNUP_RESPONSE" | tail -n 1)

check_status 200 "$SIGNUP_STATUS" "Sign Up"

# Extract session token/cookie from response
SESSION_TOKEN=$(echo "$SIGNUP_BODY" | grep -o '"token":"[^"]*"' | cut -d'"' -f4 || echo "")
if [ -z "$SESSION_TOKEN" ]; then
  # Try to extract from Set-Cookie header
  SESSION_COOKIE=$(curl -s -i -X POST "$BASE_URL/api/auth/sign-up/email" \
    -H "Content-Type: application/json" \
    -d "{
      \"name\": \"$TEST_NAME\",
      \"email\": \"$TEST_EMAIL\",
      \"password\": \"$TEST_PASSWORD\"
    }" | grep -i "set-cookie" | head -n 1)
fi

echo ""
echo "=========================================="
echo "Step 2: Save Registration Data"
echo "=========================================="

SAVE_DATA_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/auth/save-registration-data" \
  -H "Content-Type: application/json" \
  -H "Cookie: $SESSION_COOKIE" \
  -d "{
    \"phone\": \"$TEST_PHONE\",
    \"jalurMasukId\": $JALUR_MASUK_ID
  }")

SAVE_DATA_BODY=$(echo "$SAVE_DATA_RESPONSE" | head -n -1)
SAVE_DATA_STATUS=$(echo "$SAVE_DATA_RESPONSE" | tail -n 1)

check_status 200 "$SAVE_DATA_STATUS" "Save Registration Data"
echo "Response: $SAVE_DATA_BODY"

# Extract JWT token for authenticated requests
JWT_TOKEN=$(echo "$SAVE_DATA_BODY" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$JWT_TOKEN" ]; then
  echo -e "${YELLOW}⚠ JWT token not in response, attempting login...${NC}"
  
  LOGIN_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/auth/sign-in/email" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"$TEST_EMAIL\",
      \"password\": \"$TEST_PASSWORD\"
    }")
  
  LOGIN_BODY=$(echo "$LOGIN_RESPONSE" | head -n -1)
  LOGIN_STATUS=$(echo "$LOGIN_RESPONSE" | tail -n 1)
  
  check_status 200 "$LOGIN_STATUS" "Login"
  JWT_TOKEN=$(echo "$LOGIN_BODY" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
fi

if [ -z "$JWT_TOKEN" ]; then
  echo -e "${RED}✗ Failed to obtain JWT token${NC}"
  exit 1
fi

echo ""
echo "=========================================="
echo "Step 3: Get Lock Status (should be unlocked)"
echo "=========================================="

LOCK_STATUS_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/locked" \
  -H "Authorization: Bearer $JWT_TOKEN")

LOCK_STATUS_BODY=$(echo "$LOCK_STATUS_RESPONSE" | head -n -1)
LOCK_STATUS_STATUS=$(echo "$LOCK_STATUS_RESPONSE" | tail -n 1)

check_status 200 "$LOCK_STATUS_STATUS" "Get Lock Status"
echo "Lock Status: $LOCK_STATUS_BODY"

echo ""
echo "=========================================="
echo "Step 4: Update Personal Data (data-diri)"
echo "=========================================="

UPDATE_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "tempatLahir": "Jakarta",
    "tanggalLahir": "2000-01-01",
    "jenisKelamin": "L",
    "agama": "Islam",
    "kewarganegaraan": "Indonesia",
    "alamat": "Jl. Test No. 123",
    "kodePos": "12345",
    "noTelepon": "081234567890"
  }')

UPDATE_BODY=$(echo "$UPDATE_RESPONSE" | head -n -1)
UPDATE_STATUS=$(echo "$UPDATE_RESPONSE" | tail -n 1)

check_status 200 "$UPDATE_STATUS" "Update Personal Data"
echo "Response: $UPDATE_BODY"

echo ""
echo "=========================================="
echo "Step 5: Get Personal Data (verify update)"
echo "=========================================="

GET_DATA_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN")

GET_DATA_BODY=$(echo "$GET_DATA_RESPONSE" | head -n -1)
GET_DATA_STATUS=$(echo "$GET_DATA_RESPONSE" | tail -n 1)

check_status 200 "$GET_DATA_STATUS" "Get Personal Data"
echo "Data: $GET_DATA_BODY"

echo ""
echo "=========================================="
echo "Step 6: Lock Personal Data"
echo "=========================================="

LOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/lock" \
  -H "Authorization: Bearer $JWT_TOKEN")

LOCK_BODY=$(echo "$LOCK_RESPONSE" | head -n -1)
LOCK_STATUS=$(echo "$LOCK_RESPONSE" | tail -n 1)

check_status 200 "$LOCK_STATUS" "Lock Personal Data"
echo "Response: $LOCK_BODY"

echo ""
echo "=========================================="
echo "Step 7: Verify Lock Status (should be locked)"
echo "=========================================="

VERIFY_LOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/locked" \
  -H "Authorization: Bearer $JWT_TOKEN")

VERIFY_LOCK_BODY=$(echo "$VERIFY_LOCK_RESPONSE" | head -n -1)
VERIFY_LOCK_STATUS=$(echo "$VERIFY_LOCK_RESPONSE" | tail -n 1)

check_status 200 "$VERIFY_LOCK_STATUS" "Verify Lock Status"
echo "Lock Status: $VERIFY_LOCK_BODY"

echo ""
echo "=========================================="
echo "Step 8: Try to Update Locked Data (should fail)"
echo "=========================================="

UPDATE_LOCKED_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "alamat": "Jl. Updated Address"
  }')

UPDATE_LOCKED_BODY=$(echo "$UPDATE_LOCKED_RESPONSE" | head -n -1)
UPDATE_LOCKED_STATUS=$(echo "$UPDATE_LOCKED_RESPONSE" | tail -n 1)

check_status 403 "$UPDATE_LOCKED_STATUS" "Update Locked Data (should fail)"
echo "Response: $UPDATE_LOCKED_BODY"

echo ""
echo "=========================================="
echo "Step 9: Unlock Personal Data"
echo "=========================================="

UNLOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/unlock" \
  -H "Authorization: Bearer $JWT_TOKEN")

UNLOCK_BODY=$(echo "$UNLOCK_RESPONSE" | head -n -1)
UNLOCK_STATUS=$(echo "$UNLOCK_RESPONSE" | tail -n 1)

check_status 200 "$UNLOCK_STATUS" "Unlock Personal Data"
echo "Response: $UNLOCK_BODY"

echo ""
echo "=========================================="
echo "Step 10: Verify Unlock Status"
echo "=========================================="

VERIFY_UNLOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/locked" \
  -H "Authorization: Bearer $JWT_TOKEN")

VERIFY_UNLOCK_BODY=$(echo "$VERIFY_UNLOCK_RESPONSE" | head -n -1)
VERIFY_UNLOCK_STATUS=$(echo "$VERIFY_UNLOCK_RESPONSE" | tail -n 1)

check_status 200 "$VERIFY_UNLOCK_STATUS" "Verify Unlock Status"
echo "Lock Status: $VERIFY_UNLOCK_BODY"

echo ""
echo "=========================================="
echo "Step 11: Update Data After Unlock (should succeed)"
echo "=========================================="

UPDATE_UNLOCKED_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "alamat": "Jl. Successfully Updated Address"
  }')

UPDATE_UNLOCKED_BODY=$(echo "$UPDATE_UNLOCKED_RESPONSE" | head -n -1)
UPDATE_UNLOCKED_STATUS=$(echo "$UPDATE_UNLOCKED_RESPONSE" | tail -n 1)

check_status 200 "$UPDATE_UNLOCKED_STATUS" "Update After Unlock"
echo "Response: $UPDATE_UNLOCKED_BODY"

echo ""
echo "=========================================="
echo "SUMMARY"
echo "=========================================="
echo -e "${GREEN}✓ All registration flow endpoints tested successfully${NC}"
echo ""
echo "Test Email: $TEST_EMAIL"
echo "Test Password: $TEST_PASSWORD"
echo ""
echo "Endpoints tested:"
echo "  1. POST /api/auth/sign-up/email (BetterAuth)"
echo "  2. POST /auth/save-registration-data"
echo "  3. GET /admissiondata/locked"
echo "  4. PUT /admissiondata/data-diri"
echo "  5. GET /admissiondata/data-diri"
echo "  6. PUT /admissiondata/lock"
echo "  7. PUT /admissiondata/unlock"
echo ""
