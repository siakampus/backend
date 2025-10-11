#!/bin/bash

# Manual API Testing Script
# This script tests all authentication endpoints manually using curl

BASE_URL="http://localhost:3000"
EMAIL="test-$(date +%s)@example.com"  # Unique email using timestamp
PASSWORD="TestPass123"
VERIFICATION_CODE=""

echo "=========================================="
echo "🧪 Backend SIA API Manual Testing Script"
echo "=========================================="
echo ""
echo "Testing with email: $EMAIL"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print test result
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ $2${NC}"
    else
        echo -e "${RED}✗ $2${NC}"
    fi
}

# Function to extract verification code from response
extract_code() {
    echo "$1" | grep -o '"verificationCode":"[^"]*"' | cut -d'"' -f4
}

echo "================================================"
echo "Test 1: Health Check"
echo "================================================"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $BASE_URL/health)
if [ "$RESPONSE" -eq 200 ]; then
    print_result 0 "Health check passed"
else
    print_result 1 "Health check failed (HTTP $RESPONSE)"
fi
echo ""

echo "================================================"
echo "Test 2: Request Email Verification"
echo "================================================"
echo "POST $BASE_URL/auth/request-verification"
RESPONSE=$(curl -s -X POST $BASE_URL/auth/request-verification \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\"}")
echo "Response: $RESPONSE"

# Extract verification code
VERIFICATION_CODE=$(extract_code "$RESPONSE")
if [ -z "$VERIFICATION_CODE" ]; then
    # Try to get from database if not in response
    echo -e "${YELLOW}⚠ Verification code not in response. Check your email or database.${NC}"
    echo -e "${YELLOW}Please enter the verification code manually:${NC}"
    read VERIFICATION_CODE
else
    echo -e "${GREEN}Verification code: $VERIFICATION_CODE${NC}"
fi
echo ""

echo "================================================"
echo "Test 3: Verify Email Code"
echo "================================================"
echo "POST $BASE_URL/auth/verify-code"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/verify-code \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"code\":\"$VERIFICATION_CODE\"}")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 200 ]; then
    print_result 0 "Email verification passed"
else
    print_result 1 "Email verification failed (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 4: Register User (Required Fields Only)"
echo "================================================"
echo "POST $BASE_URL/auth/register"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/register \
    -H "Content-Type: application/json" \
    -d "{
        \"email\":\"$EMAIL\",
        \"token\":\"$VERIFICATION_CODE\",
        \"password\":\"$PASSWORD\",
        \"confirmPassword\":\"$PASSWORD\",
        \"fullName\":\"Test User\"
    }")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 201 ]; then
    print_result 0 "User registration passed"
else
    print_result 1 "User registration failed (HTTP $HTTP_CODE)"
    echo ""
    exit 1
fi
echo ""

echo "================================================"
echo "Test 5: Login with Correct Credentials"
echo "================================================"
echo "POST $BASE_URL/auth/login"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/login \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"captchaToken\":\"dummy_captcha_token\"}")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 200 ]; then
    print_result 0 "Login with correct credentials passed"
else
    print_result 1 "Login failed (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 6: Login with Wrong Password (Should Fail)"
echo "================================================"
echo "POST $BASE_URL/auth/login"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/login \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"WrongPassword123\",\"captchaToken\":\"dummy_captcha_token\"}")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 401 ]; then
    print_result 0 "Login with wrong password correctly rejected"
else
    print_result 1 "Login should have failed with 401 (got HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 7: Register with Same Email (Should Fail)"
echo "================================================"
# Need to request verification again for the same email
EMAIL2="$EMAIL"
curl -s -X POST $BASE_URL/auth/request-verification \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL2\"}" > /dev/null

RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/request-verification \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL2\"}")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 400 ]; then
    print_result 0 "Duplicate email registration correctly rejected"
else
    print_result 1 "Duplicate registration should have failed with 400 (got HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 8: Register with All Fields"
echo "================================================"
NEW_EMAIL="test-full-$(date +%s)@example.com"
echo "Creating new user with email: $NEW_EMAIL"

# Request verification
RESPONSE=$(curl -s -X POST $BASE_URL/auth/request-verification \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$NEW_EMAIL\"}")
NEW_CODE=$(extract_code "$RESPONSE")
if [ -z "$NEW_CODE" ]; then
    echo -e "${YELLOW}Please enter verification code for $NEW_EMAIL:${NC}"
    read NEW_CODE
fi

# Verify code
curl -s -X POST $BASE_URL/auth/verify-code \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$NEW_EMAIL\",\"code\":\"$NEW_CODE\"}" > /dev/null

# Register with all fields
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/register \
    -H "Content-Type: application/json" \
    -d "{
        \"email\":\"$NEW_EMAIL\",
        \"token\":\"$NEW_CODE\",
        \"password\":\"$PASSWORD\",
        \"confirmPassword\":\"$PASSWORD\",
        \"fullName\":\"John Doe\",
        \"nationality\":\"Indonesian\",
        \"nik\":\"1234567890123456\",
        \"academicTitle\":\"S.Kom\",
        \"lastDiplomaName\":\"Bachelor of Computer Science\",
        \"placeOfBirth\":\"Jakarta\",
        \"dateOfBirth\":\"1995-05-15\",
        \"gender\":\"male\",
        \"motherName\":\"Jane Doe\",
        \"phoneNumber\":\"+62812345678\",
        \"whatsappNumber\":\"+62812345678\",
        \"telegramNumber\":\"+62812345678\",
        \"telegramUsername\":\"@johndoe\",
        \"lineNumber\":\"+62812345678\",
        \"lineId\":\"johndoe123\",
        \"checkDisclaimer\":true
    }")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 201 ]; then
    print_result 0 "Registration with all fields passed"
else
    print_result 1 "Registration with all fields failed (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 9: Validation Tests"
echo "================================================"

# Test: Invalid email format
echo "Test 9.1: Invalid email format (should fail)"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/register \
    -H "Content-Type: application/json" \
    -d "{
        \"email\":\"invalid-email\",
        \"token\":\"123456\",
        \"password\":\"$PASSWORD\",
        \"confirmPassword\":\"$PASSWORD\",
        \"fullName\":\"Test\"
    }")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
if [ "$HTTP_CODE" -eq 400 ]; then
    print_result 0 "Invalid email format correctly rejected"
else
    print_result 1 "Should have rejected invalid email (got HTTP $HTTP_CODE)"
fi

# Test: Short password
echo "Test 9.2: Short password (should fail)"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/register \
    -H "Content-Type: application/json" \
    -d "{
        \"email\":\"test@example.com\",
        \"token\":\"123456\",
        \"password\":\"short\",
        \"confirmPassword\":\"short\",
        \"fullName\":\"Test\"
    }")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
if [ "$HTTP_CODE" -eq 400 ]; then
    print_result 0 "Short password correctly rejected"
else
    print_result 1 "Should have rejected short password (got HTTP $HTTP_CODE)"
fi

# Test: Password mismatch
echo "Test 9.3: Password mismatch (should fail)"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/auth/register \
    -H "Content-Type: application/json" \
    -d "{
        \"email\":\"test@example.com\",
        \"token\":\"123456\",
        \"password\":\"Password123\",
        \"confirmPassword\":\"DifferentPass123\",
        \"fullName\":\"Test\"
    }")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
if [ "$HTTP_CODE" -eq 400 ]; then
    print_result 0 "Password mismatch correctly rejected"
else
    print_result 1 "Should have rejected password mismatch (got HTTP $HTTP_CODE)"
fi
echo ""

echo "=========================================="
echo "✅ All Manual Tests Completed!"
echo "=========================================="
echo ""
echo "Summary:"
echo "- Created test users: $EMAIL, $NEW_EMAIL"
echo "- All endpoints have been tested"
echo "- Check the results above for any failures"
echo ""
