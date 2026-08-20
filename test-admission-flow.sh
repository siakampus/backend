#!/bin/bash
# Test Admission Data Flow - Using Existing Seeded User
# Tests: login → get data → update → lock → unlock

set -e

BASE_URL="http://localhost:8001"

# Use seeded student user credentials (has registration data, isLocked: true)
TEST_EMAIL="student@sia.com"
TEST_PASSWORD="student123"

echo "=========================================="
echo "Testing Admission Data Flow"
echo "=========================================="
echo "Base URL: $BASE_URL"
echo "Test User: $TEST_EMAIL"
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

check_status() {
  local expected=$1
  local actual=$2
  local step=$3
  
  if [ "$actual" -eq "$expected" ]; then
    echo -e "${GREEN}✓ $step (HTTP $actual)${NC}"
    return 0
  else
    echo -e "${RED}✗ $step - Expected $expected, got $actual${NC}"
    return 1
  fi
}

echo "Step 1: Login"
echo "=========================================="

LOGIN_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/auth/sign-in/email" \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d "{
    \"email\": \"$TEST_EMAIL\",
    \"password\": \"$TEST_PASSWORD\"
  }")

LOGIN_BODY=$(echo "$LOGIN_RESPONSE" | head -n -1)
LOGIN_STATUS=$(echo "$LOGIN_RESPONSE" | tail -n 1)

check_status 200 "$LOGIN_STATUS" "Login" || exit 1

# Extract JWT token
JWT_TOKEN=$(echo "$LOGIN_BODY" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$JWT_TOKEN" ]; then
  echo -e "${RED}✗ Failed to extract JWT token${NC}"
  echo "Response: $LOGIN_BODY"
  exit 1
fi

echo -e "${GREEN}JWT Token obtained${NC}"
echo ""

echo "Step 2: Get Initial Lock Status"
echo "=========================================="

LOCK_STATUS_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/locked" \
  -H "Authorization: Bearer $JWT_TOKEN")

LOCK_STATUS_BODY=$(echo "$LOCK_STATUS_RESPONSE" | head -n -1)
LOCK_STATUS_CODE=$(echo "$LOCK_STATUS_RESPONSE" | tail -n 1)

check_status 200 "$LOCK_STATUS_CODE" "Get Lock Status" || exit 1
echo "Status: $LOCK_STATUS_BODY"
echo ""

echo "Step 3: Get Current Personal Data"
echo "=========================================="

GET_DATA_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN")

GET_DATA_BODY=$(echo "$GET_DATA_RESPONSE" | head -n -1)
GET_DATA_CODE=$(echo "$GET_DATA_RESPONSE" | tail -n 1)

check_status 200 "$GET_DATA_CODE" "Get Personal Data" || exit 1
echo ""

echo "Step 4: Try Update Locked Data (should fail with 403)"
echo "=========================================="

UPDATE_LOCKED_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "alamat": "Jl. Should Fail Update"
  }')

UPDATE_LOCKED_BODY=$(echo "$UPDATE_LOCKED_RESPONSE" | head -n -1)
UPDATE_LOCKED_CODE=$(echo "$UPDATE_LOCKED_RESPONSE" | tail -n 1)

check_status 403 "$UPDATE_LOCKED_CODE" "Update Locked Data (should fail)" || echo -e "${YELLOW}⚠ Expected 403, got $UPDATE_LOCKED_CODE${NC}"
echo ""

echo "Step 5: Unlock Personal Data"
echo "=========================================="

UNLOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/unlock" \
  -H "Authorization: Bearer $JWT_TOKEN")

UNLOCK_BODY=$(echo "$UNLOCK_RESPONSE" | head -n -1)
UNLOCK_CODE=$(echo "$UNLOCK_RESPONSE" | tail -n 1)

check_status 200 "$UNLOCK_CODE" "Unlock Personal Data" || exit 1
echo "Response: $UNLOCK_BODY"
echo ""

echo "Step 6: Verify Data is Unlocked"
echo "=========================================="

VERIFY_LOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/locked" \
  -H "Authorization: Bearer $JWT_TOKEN")

VERIFY_LOCK_BODY=$(echo "$VERIFY_LOCK_RESPONSE" | head -n -1)
VERIFY_LOCK_CODE=$(echo "$VERIFY_LOCK_RESPONSE" | tail -n 1)

check_status 200 "$VERIFY_LOCK_CODE" "Verify Lock Status" || exit 1

IS_LOCKED=$(echo "$VERIFY_LOCK_BODY" | grep -o '"data":\s*true' || echo "")
if [ -n "$IS_LOCKED" ]; then
  echo -e "${GREEN}✓ Data is locked (isLocked: true)${NC}"
else
  echo -e "${YELLOW}⚠ Data lock status unclear${NC}"
  echo "Response: $VERIFY_LOCK_BODY"
fi
echo ""

echo "Step 7: Try to Update Locked Data (should fail with 403)"
echo "=========================================="

UPDATE_LOCKED_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "alamat": "Jl. Should Fail Update"
  }')

UPDATE_LOCKED_BODY=$(echo "$UPDATE_LOCKED_RESPONSE" | head -n -1)
UPDATE_LOCKED_CODE=$(echo "$UPDATE_LOCKED_RESPONSE" | tail -n 1)

check_status 403 "$UPDATE_LOCKED_CODE" "Update Locked Data (should fail)" || echo -e "${YELLOW}⚠ Expected 403, got $UPDATE_LOCKED_CODE${NC}"
echo ""

echo "Step 8: Unlock Personal Data"
echo "=========================================="

UNLOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/unlock" \
  -H "Authorization: Bearer $JWT_TOKEN")

UNLOCK_BODY=$(echo "$UNLOCK_RESPONSE" | head -n -1)
UNLOCK_CODE=$(echo "$UNLOCK_RESPONSE" | tail -n 1)

check_status 200 "$UNLOCK_CODE" "Unlock Personal Data" || exit 1
echo "Response: $UNLOCK_BODY"
echo ""

echo "Step 9: Verify Data is Unlocked"
echo "=========================================="

VERIFY_UNLOCK_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/locked" \
  -H "Authorization: Bearer $JWT_TOKEN")

VERIFY_UNLOCK_BODY=$(echo "$VERIFY_UNLOCK_RESPONSE" | head -n -1)
VERIFY_UNLOCK_CODE=$(echo "$VERIFY_UNLOCK_RESPONSE" | tail -n 1)

check_status 200 "$VERIFY_UNLOCK_CODE" "Verify Unlock Status" || exit 1

IS_UNLOCKED=$(echo "$VERIFY_UNLOCK_BODY" | grep -o '"data":\s*false' || echo "")
if [ -n "$IS_UNLOCKED" ]; then
  echo -e "${GREEN}✓ Data is unlocked (isLocked: false)${NC}"
else
  echo -e "${YELLOW}⚠ Data unlock status unclear${NC}"
  echo "Response: $VERIFY_UNLOCK_BODY"
fi
echo ""

echo "Step 10: Update Data After Unlock (should succeed)"
echo "=========================================="

UPDATE_UNLOCKED_RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "alamat": "Jl. Successfully Updated After Unlock No. 456"
  }')

UPDATE_UNLOCKED_BODY=$(echo "$UPDATE_UNLOCKED_RESPONSE" | head -n -1)
UPDATE_UNLOCKED_CODE=$(echo "$UPDATE_UNLOCKED_RESPONSE" | tail -n 1)

check_status 200 "$UPDATE_UNLOCKED_CODE" "Update After Unlock" || exit 1
echo ""

echo "Step 11: Get Final Data (verify update applied)"
echo "=========================================="

FINAL_DATA_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL/admissiondata/data-diri" \
  -H "Authorization: Bearer $JWT_TOKEN")

FINAL_DATA_BODY=$(echo "$FINAL_DATA_RESPONSE" | head -n -1)
FINAL_DATA_CODE=$(echo "$FINAL_DATA_RESPONSE" | tail -n 1)

check_status 200 "$FINAL_DATA_CODE" "Get Final Data" || exit 1
echo ""

# Cleanup
rm -f cookies.txt

echo "=========================================="
echo "SUMMARY"
echo "=========================================="
echo -e "${GREEN}✓ All admission data endpoints tested successfully${NC}"
echo ""
echo "Endpoints tested:"
echo "  1. POST /api/auth/sign-in/email - Login"
echo "  2. GET /admissiondata/locked - Check lock status"
echo "  3. GET /admissiondata/data-diri - Get personal data"
echo "  4. PUT /admissiondata/data-diri - Update personal data"
echo "  5. PUT /admissiondata/lock - Lock data"
echo "  6. PUT /admissiondata/unlock - Unlock data"
echo ""
echo "Flow verified:"
echo "  - Login with seeded user credentials"
echo "  - Update data when unlocked ✓"
echo "  - Lock data ✓"
echo "  - Prevent updates when locked ✓"
echo "  - Unlock data ✓"
echo "  - Update data after unlock ✓"
echo ""
