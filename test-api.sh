#!/bin/bash

# Manual API Testing Script
# This script tests all authentication and data endpoints manually using curl
#
# REQUIREMENTS:
# - curl: Should be pre-installed on most systems.
# - jq: A command-line JSON processor. Install with `brew install jq` (macOS) or `sudo apt-get install jq` (Debian/Ubuntu).

# --- Configuration ---
BASE_URL="http://localhost:3000"
EMAIL="test-$(date +%s)@example.com"  # Unique email using timestamp
PASSWORD="TestPass123"
VERIFICATION_CODE=""
JWT_TOKEN=""

# --- Script Setup ---
echo "=========================================="
echo "🧪 Backend SIA API Manual Testing Script"
echo "=========================================="
echo ""
echo "Testing with email: $EMAIL"
echo ""

# Check for jq
if ! command -v jq &> /dev/null
then
    echo -e "${RED}Error: jq is not installed.${NC}"
    echo "Please install jq to run this script. (e.g., 'brew install jq' or 'sudo apt-get install jq')"
    exit 1
fi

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
    echo "$1" | jq -r '.verificationCode // empty'
}

# Function to extract JWT token from response
extract_jwt() {
    echo "$1" | jq -r '.token // empty'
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
    JWT_TOKEN=$(extract_jwt "$BODY")
    if [ -n "$JWT_TOKEN" ]; then
        print_result 0 "JWT Token successfully extracted"
    else
        print_result 1 "Failed to extract JWT Token"
        exit 1
    fi
else
    print_result 1 "Login failed (HTTP $HTTP_CODE)"
    exit 1
fi
echo ""

echo "================================================"
echo "Test 6: Fetch Personal Data (Type 1)"
echo "================================================"
echo "GET $BASE_URL/personaldata/1"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/personaldata/1" \
    -H "Authorization: Bearer $JWT_TOKEN")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 200 ]; then
    print_result 0 "Fetch personal data passed"
else
    print_result 1 "Fetch personal data failed (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 7: Update Personal Data (Type 1)"
echo "================================================"
echo "PUT $BASE_URL/personaldata/1"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$BASE_URL/personaldata/1" \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"addressOrigin": "Jl. Jendral Sudirman No. 123"}')
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 200 ]; then
    print_result 0 "Update personal data passed"
else
    print_result 1 "Update personal data failed (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 8: Upload Document Files (Type 3)"
echo "================================================"
echo "PUT $BASE_URL/personaldata/3"
# Create dummy files for upload
touch dummy-ktp.pdf
touch dummy-kk.pdf

RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$BASE_URL/personaldata/3" \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -F "ktp_file=@dummy-ktp.pdf" \
    -F "kk_file=@dummy-kk.pdf")

# Clean up dummy files
rm dummy-ktp.pdf
rm dummy-kk.pdf

HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 200 ]; then
    print_result 0 "File upload passed"
else
    print_result 1 "File upload failed (HTTP $HTTP_CODE)"
fi
echo ""


echo "================================================"
echo "Test 9: Login with Wrong Password (Should Fail)"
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
echo "Test 10: Register with Same Email (Should Fail)"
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
echo "Test 11: Register with All Fields"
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
echo "Test 12: Validation Tests"
echo "================================================"

# Test: Invalid email format
echo "Test 12.1: Invalid email format (should fail)"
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
echo "Test 12.2: Short password (should fail)"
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
echo "Test 12.3: Password mismatch (should fail)"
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

echo "================================================"
echo "Test 7.5: Lock Personal Data"
echo "================================================"
echo "PUT $BASE_URL/personaldata/lock"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$BASE_URL/personaldata/lock" \
    -H "Authorization: Bearer $JWT_TOKEN")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 200 ]; then
    print_result 0 "Lock personal data passed"
else
    print_result 1 "Lock personal data failed (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test 7.6: Update Personal Data After Lock (Should Fail)"
echo "================================================"
echo "PUT $BASE_URL/personaldata/1"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$BASE_URL/personaldata/1" \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"addressOrigin": "New Address After Lock"}')
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 500 ]; then
    print_result 0 "Update personal data after lock correctly failed"
else
    print_result 1 "Update should have failed after lock (got HTTP $HTTP_CODE)"
fi
echo ""

echo "=========================================="
echo "✅ All Manual Tests Completed!"
echo "=========================================="
echo ""

echo "================================================"
echo "ADMIN TESTS - Registration List"
echo "================================================"

echo "================================================"
echo "Admin Test 1: Access without authentication (Should Fail)"
echo "================================================"
echo "GET $BASE_URL/admin/registrations"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 401 ]; then
    print_result 0 "Correctly rejected unauthenticated request"
else
    print_result 1 "Should have rejected unauthenticated request (got HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Admin Test 2: Access with non-admin user (Should Fail)"
echo "================================================"
echo "GET $BASE_URL/admin/registrations"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations" \
    -H "Authorization: Bearer $JWT_TOKEN")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 403 ]; then
    print_result 0 "Correctly rejected non-admin user"
else
    print_result 1 "Should have rejected non-admin user (got HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Admin Test 3: Create admin user for testing"
echo "================================================"
ADMIN_EMAIL="admin-$(date +%s)@example.com"
echo "Creating admin user with email: $ADMIN_EMAIL"

# Note: You'll need to manually create an admin user in the database or modify the registration
echo -e "${YELLOW}⚠ To test admin endpoints, you need to manually create an admin user.${NC}"
echo -e "${YELLOW}  Or manually update an existing user's role to 'admin' in the database.${NC}"
echo -e "${YELLOW}  Example SQL: UPDATE users SET role='admin' WHERE email='$EMAIL';${NC}"
echo ""
echo -e "${YELLOW}Do you have an admin JWT token? (y/n)${NC}"
read HAS_ADMIN_TOKEN

if [ "$HAS_ADMIN_TOKEN" = "y" ]; then
    echo "Please enter the admin JWT token:"
    read ADMIN_JWT_TOKEN

    echo "================================================"
    echo "Admin Test 4: Get student registrations (basic)"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?skip=0&take=10"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?skip=0&take=10" \
        -H "Authorization: Bearer $ADMIN_JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Successfully retrieved registrations list"
    else
        print_result 1 "Failed to retrieve registrations (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 5: Get registrations with filters"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?skip=0&take=20&status=pending"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?skip=0&take=20&status=pending" \
        -H "Authorization: Bearer $ADMIN_JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Successfully filtered by status"
    else
        print_result 1 "Failed to filter by status (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 6: Get registrations with faculty filter"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?programChoice1Faculty=Engineering"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?programChoice1Faculty=Engineering" \
        -H "Authorization: Bearer $ADMIN_JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Successfully filtered by faculty"
    else
        print_result 1 "Failed to filter by faculty (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 7: Invalid pagination parameters"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?skip=-1&take=10"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?skip=-1&take=10" \
        -H "Authorization: Bearer $ADMIN_JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 400 ]; then
        print_result 0 "Correctly rejected invalid skip parameter"
    else
        print_result 1 "Should have rejected invalid skip (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 8: Take exceeds maximum"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?skip=0&take=200"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?skip=0&take=200" \
        -H "Authorization: Bearer $ADMIN_JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 400 ]; then
        print_result 0 "Correctly rejected take > 100"
    else
        print_result 1 "Should have rejected take > 100 (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 9: Large skip value"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?skip=1000&take=10"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?skip=1000&take=10" \
        -H "Authorization: Bearer $ADMIN_JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Successfully handled large skip value"
    else
        print_result 1 "Failed to handle large skip (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 10: Combined filters"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?skip=0&take=50&status=approved&programChoice1Faculty=Medicine"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?skip=0&take=50&status=approved&programChoice1Faculty=Medicine" \
        -H "Authorization: Bearer $ADMIN_JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Successfully applied combined filters"
    else
        print_result 1 "Failed with combined filters (got HTTP $HTTP_CODE)"
    fi
    echo ""
else
    echo -e "${YELLOW}⚠ Skipping admin tests. Create an admin user to test admin endpoints.${NC}"
    echo ""
fi

echo "=========================================="
echo "✅ All Tests Completed!"
echo "=========================================="
echo ""
echo "Summary:"
echo "- Created test users: $EMAIL, $NEW_EMAIL"
echo "- All endpoints have been tested, including personal data and file uploads."
echo "- Admin endpoints tested if admin token was provided"
echo "- Check the results above for any failures"
echo ""
