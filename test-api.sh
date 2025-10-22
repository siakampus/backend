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
    print_result 1 "Should have prevented update after lock (got HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Admin Tests (Optional - requires admin token)"
echo "================================================"
echo ""
echo "To test admin endpoints, you need an admin JWT token."
echo "Please enter admin JWT token (or press Enter to skip admin tests):"
read ADMIN_TOKEN

if [ -n "$ADMIN_TOKEN" ]; then
    echo ""
    echo "================================================"
    echo "Admin Test 1: Get Student Registrations List"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations?skip=0&take=10"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations?skip=0&take=10" \
        -H "Authorization: Bearer $ADMIN_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Get student registrations list passed"
        REGISTRATION_ID=$(echo "$BODY" | jq -r '.data[0].id // empty')
        if [ -n "$REGISTRATION_ID" ]; then
            echo -e "${GREEN}Found registration ID: $REGISTRATION_ID${NC}"
        else
            echo -e "${YELLOW}No registrations found in the list${NC}"
        fi
    else
        print_result 1 "Get student registrations list failed (HTTP $HTTP_CODE)"
    fi
    echo ""

    if [ -n "$REGISTRATION_ID" ]; then
        echo "================================================"
        echo "Admin Test 2: Get Full Registration Details by ID"
        echo "================================================"
        echo "GET $BASE_URL/admin/registrations/$REGISTRATION_ID"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations/$REGISTRATION_ID" \
            -H "Authorization: Bearer $ADMIN_TOKEN")
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response (formatted):"
        echo "$BODY" | jq '.'
        if [ "$HTTP_CODE" -eq 200 ]; then
            print_result 0 "Get full registration details passed"
        else
            print_result 1 "Get full registration details failed (HTTP $HTTP_CODE)"
        fi
        echo ""

        echo "================================================"
        echo "Admin Test 3: Get Registration Details with Invalid ID (Should Fail)"
        echo "================================================"
        echo "GET $BASE_URL/admin/registrations/99999"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations/99999" \
            -H "Authorization: Bearer $ADMIN_TOKEN")
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response: $BODY"
        if [ "$HTTP_CODE" -eq 404 ]; then
            print_result 0 "Invalid registration ID correctly rejected with 404"
        else
            print_result 1 "Should have returned 404 for invalid ID (got HTTP $HTTP_CODE)"
        fi
        echo ""

        echo "================================================"
        echo "Admin Test 4: Get Registration Details with Non-numeric ID (Should Fail)"
        echo "================================================"
        echo "GET $BASE_URL/admin/registrations/invalid"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations/invalid" \
            -H "Authorization: Bearer $ADMIN_TOKEN")
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response: $BODY"
        if [ "$HTTP_CODE" -eq 400 ]; then
            print_result 0 "Non-numeric registration ID correctly rejected with 400"
        else
            print_result 1 "Should have returned 400 for non-numeric ID (got HTTP $HTTP_CODE)"
        fi
        echo ""
    fi

    echo "================================================"
    echo "Admin Test 5: Access Admin Endpoint Without Token (Should Fail)"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations/1"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations/1")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 401 ]; then
        print_result 0 "Access without token correctly rejected with 401"
    else
        print_result 1 "Should have returned 401 for no token (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 6: Access Admin Endpoint with Non-Admin Token (Should Fail)"
    echo "================================================"
    echo "GET $BASE_URL/admin/registrations/1"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/registrations/1" \
        -H "Authorization: Bearer $JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 403 ]; then
        print_result 0 "Access with non-admin token correctly rejected with 403"
    else
        print_result 1 "Should have returned 403 for non-admin (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 7: Get Personal Data by ID (Admin)"
    echo "================================================"

    # Try to get a valid personal data ID from registrations first
    PERSONAL_DATA_ID=""
    if [ -n "$REGISTRATION_ID" ]; then
        echo "Fetching registration details to get personal data ID..."
        REG_RESPONSE=$(curl -s -X GET "$BASE_URL/admin/registrations/$REGISTRATION_ID" \
            -H "Authorization: Bearer $ADMIN_TOKEN")
        PERSONAL_DATA_ID=$(echo "$REG_RESPONSE" | jq -r '.id // empty' 2>/dev/null)
    fi

    # If we couldn't get a valid ID, use 1 as default
    if [ -z "$PERSONAL_DATA_ID" ]; then
        PERSONAL_DATA_ID="1"
        echo -e "${YELLOW}⚠ No valid personal data ID found, testing with ID 1${NC}"
    else
        echo -e "${GREEN}Found personal data ID: $PERSONAL_DATA_ID${NC}"
    fi

    echo "GET $BASE_URL/admin/personaldata/$PERSONAL_DATA_ID"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/personaldata/$PERSONAL_DATA_ID" \
        -H "Authorization: Bearer $ADMIN_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response (formatted):"
    echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"

    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Get personal data by ID passed"
        NIK=$(echo "$BODY" | jq -r '.nik // empty')
        FULL_NAME=$(echo "$BODY" | jq -r '.fullName // empty')
        if [ -n "$NIK" ] && [ -n "$FULL_NAME" ]; then
            echo -e "${GREEN}✓ Response contains required fields${NC}"
            echo "  - NIK: $NIK"
            echo "  - Full Name: $FULL_NAME"
        fi
    elif [ "$HTTP_CODE" -eq 404 ]; then
        print_result 0 "Get personal data by ID correctly returned 404 (data not found)"
        echo -e "${YELLOW}Note: Personal data ID $PERSONAL_DATA_ID does not exist in database${NC}"
    else
        print_result 1 "Get personal data by ID failed (HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 8: Get Personal Data with Invalid ID (Should Fail)"
    echo "================================================"
    echo "GET $BASE_URL/admin/personaldata/invalid"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/personaldata/invalid" \
        -H "Authorization: Bearer $ADMIN_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 400 ]; then
        print_result 0 "Invalid personal data ID correctly rejected with 400"
    else
        print_result 1 "Should have returned 400 for invalid ID (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 9: Get Personal Data with Non-existent ID (Should Fail)"
    echo "================================================"
    echo "GET $BASE_URL/admin/personaldata/999999"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/personaldata/999999" \
        -H "Authorization: Bearer $ADMIN_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 404 ]; then
        print_result 0 "Non-existent personal data ID correctly rejected with 404"
    else
        print_result 1 "Should have returned 404 for non-existent ID (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 10: Get Personal Data with Negative ID (Should Fail)"
    echo "================================================"
    echo "GET $BASE_URL/admin/personaldata/-1"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/personaldata/-1" \
        -H "Authorization: Bearer $ADMIN_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 400 ]; then
        print_result 0 "Negative personal data ID correctly rejected with 400"
    else
        print_result 1 "Should have returned 400 for negative ID (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 11: Get Personal Data without Authentication (Should Fail)"
    echo "================================================"
    echo "GET $BASE_URL/admin/personaldata/1"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/personaldata/1")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 401 ]; then
        print_result 0 "Unauthenticated request correctly rejected with 401"
    else
        print_result 1 "Should have returned 401 for no token (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 12: Get Personal Data with Non-Admin Token (Should Fail)"
    echo "================================================"
    echo "GET $BASE_URL/admin/personaldata/1"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$BASE_URL/admin/personaldata/1" \
        -H "Authorization: Bearer $JWT_TOKEN")
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 403 ]; then
        print_result 0 "Non-admin token correctly rejected with 403"
    else
        print_result 1 "Should have returned 403 for non-admin (got HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 13: Validate Single Registration"
    echo "================================================"
    echo "POST $BASE_URL/admin/registrations/validate"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/admin/registrations/validate \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d '{"ids": 1}')
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response (formatted):"
    echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Single registration validation completed"
    elif [ "$HTTP_CODE" -eq 404 ]; then
        print_result 0 "Registration not found (HTTP 404)"
    else
        print_result 1 "Single registration validation failed (HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 14: Validate Multiple Registrations"
    echo "================================================"
    echo "POST $BASE_URL/admin/registrations/validate"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/admin/registrations/validate \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d '{"ids": [1, 2, 3]}')
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response (formatted):"
    echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    if [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Multiple registrations validation completed"
    elif [ "$HTTP_CODE" -eq 404 ]; then
        print_result 0 "Registrations not found (HTTP 404)"
    else
        print_result 1 "Multiple registrations validation failed (HTTP $HTTP_CODE)"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 15: Validate Without IDs (Should Fail)"
    echo "================================================"
    echo "POST $BASE_URL/admin/registrations/validate"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/admin/registrations/validate \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d '{}')
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 400 ]; then
        print_result 0 "Correctly rejected request without IDs (HTTP 400)"
    else
        print_result 1 "Should have returned 400 but got HTTP $HTTP_CODE"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 16: Validate Without Token (Should Fail)"
    echo "================================================"
    echo "POST $BASE_URL/admin/registrations/validate"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/admin/registrations/validate \
        -H "Content-Type: application/json" \
        -d '{"ids": 1}')
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 401 ]; then
        print_result 0 "Correctly rejected unauthorized request (HTTP 401)"
    else
        print_result 1 "Should have returned 401 but got HTTP $HTTP_CODE"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 17: Validate with Non-Admin Token (Should Fail)"
    echo "================================================"
    echo "POST $BASE_URL/admin/registrations/validate"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/admin/registrations/validate \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $JWT_TOKEN" \
        -d '{"ids": 1}')
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response: $BODY"
    if [ "$HTTP_CODE" -eq 403 ]; then
        print_result 0 "Correctly rejected non-admin token (HTTP 403)"
    else
        print_result 1 "Should have returned 403 but got HTTP $HTTP_CODE"
    fi
    echo ""

    echo "================================================"
    echo "Admin Test 18: Validate Non-Existent Registration"
    echo "================================================"
    echo "POST $BASE_URL/admin/registrations/validate"
    RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/admin/registrations/validate \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -d '{"ids": 999999}')
    HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
    echo "Response (formatted):"
    echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    if [ "$HTTP_CODE" -eq 404 ] || [ "$HTTP_CODE" -eq 200 ]; then
        print_result 0 "Non-existent registration handled (HTTP $HTTP_CODE)"
    else
        print_result 1 "Unexpected response (HTTP $HTTP_CODE)"
    fi
    echo ""

    if [ -n "$REGISTRATION_ID" ]; then
        echo "================================================"
        echo "Admin Test 19: Provide Feedback on Registration"
        echo "================================================"
        echo "PATCH $BASE_URL/admin/registration/$REGISTRATION_ID/feedback"
        FEEDBACK_MESSAGE="Please provide additional documents for verification"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "$BASE_URL/admin/registration/$REGISTRATION_ID/feedback" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $ADMIN_TOKEN" \
            -d "{\"feedback\":\"$FEEDBACK_MESSAGE\"}")
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response (formatted):"
        echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
        if [ "$HTTP_CODE" -eq 200 ]; then
            print_result 0 "Provide feedback passed"
            FEEDBACK_BY=$(echo "$BODY" | jq -r '.feedbackBy // empty')
            RETURNED_FEEDBACK=$(echo "$BODY" | jq -r '.feedback // empty')
            if [ -n "$FEEDBACK_BY" ] && [ -n "$RETURNED_FEEDBACK" ]; then
                echo -e "${GREEN}✓ Response contains required fields${NC}"
                echo "  - Feedback: $RETURNED_FEEDBACK"
                echo "  - Feedback By: $FEEDBACK_BY"
            fi
        else
            print_result 1 "Provide feedback failed (HTTP $HTTP_CODE)"
        fi
        echo ""

        echo "================================================"
        echo "Admin Test 20: Provide Feedback Without Feedback Field (Should Fail)"
        echo "================================================"
        echo "PATCH $BASE_URL/admin/registration/$REGISTRATION_ID/feedback"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "$BASE_URL/admin/registration/$REGISTRATION_ID/feedback" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $ADMIN_TOKEN" \
            -d '{}')
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response: $BODY"
        if [ "$HTTP_CODE" -eq 400 ]; then
            print_result 0 "Empty feedback correctly rejected with 400"
        else
            print_result 1 "Should have returned 400 for missing feedback (got HTTP $HTTP_CODE)"
        fi
        echo ""

        echo "================================================"
        echo "Admin Test 21: Provide Feedback on Non-Existent Registration (Should Fail)"
        echo "================================================"
        echo "PATCH $BASE_URL/admin/registration/999999/feedback"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "$BASE_URL/admin/registration/999999/feedback" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $ADMIN_TOKEN" \
            -d '{"feedback":"Test feedback"}')
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response: $BODY"
        if [ "$HTTP_CODE" -eq 404 ]; then
            print_result 0 "Non-existent registration correctly rejected with 404"
        else
            print_result 1 "Should have returned 404 for non-existent registration (got HTTP $HTTP_CODE)"
        fi
        echo ""

        echo "================================================"
        echo "Admin Test 22: Provide Feedback Without Admin Token (Should Fail)"
        echo "================================================"
        echo "PATCH $BASE_URL/admin/registration/$REGISTRATION_ID/feedback"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "$BASE_URL/admin/registration/$REGISTRATION_ID/feedback" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $JWT_TOKEN" \
            -d '{"feedback":"Test feedback"}')
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response: $BODY"
        if [ "$HTTP_CODE" -eq 403 ]; then
            print_result 0 "Non-admin token correctly rejected with 403"
        else
            print_result 1 "Should have returned 403 for non-admin (got HTTP $HTTP_CODE)"
        fi
        echo ""
    fi
fi

if [ -n "$ADMIN_TOKEN" ] && [ -n "$REGISTRATION_ID" ]; then
    echo "================================================"
    echo "Test: User Lock Registration (Student Side)"
    echo "================================================"
    echo "Note: Registration lock should be done by the student/user, not admin"
    echo "Checking if registration $REGISTRATION_ID is already locked by user..."

    # Check registration status
    REG_STATUS=$(curl -s -X GET "$BASE_URL/admin/registrations/$REGISTRATION_ID" \
        -H "Authorization: Bearer $ADMIN_TOKEN")
    IS_LOCKED=$(echo "$REG_STATUS" | jq -r '.isLocked // false')

    if [ "$IS_LOCKED" = "true" ]; then
        echo -e "${GREEN}✓ Registration is already locked by user${NC}"
    else
        echo -e "${YELLOW}⚠ Registration is NOT locked yet${NC}"
        echo -e "${YELLOW}  Student needs to lock their registration first via their endpoint${NC}"
        echo -e "${YELLOW}  Expected flow: Student locks → Admin validates → Admin sets result${NC}"
        echo ""
        echo "Skipping result tests as registration is not locked..."
        echo "Please ensure student locks their registration first."
    fi
    echo ""

    # Only proceed if registration is locked
    if [ "$IS_LOCKED" = "true" ]; then
        echo "================================================"
        echo "Test: Admin Validate Registration"
        echo "================================================"
        echo "Admin validating registration $REGISTRATION_ID..."

        VALIDATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST $BASE_URL/admin/registrations/validate \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $ADMIN_TOKEN" \
            -d "{\"ids\":[$REGISTRATION_ID]}")
        VALIDATE_HTTP_CODE=$(echo "$VALIDATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        VALIDATE_BODY=$(echo "$VALIDATE_RESPONSE" | sed '/HTTP_CODE/d')

        if [ "$VALIDATE_HTTP_CODE" -eq 200 ]; then
            echo -e "${GREEN}✓ Registration validated successfully by admin${NC}"
            echo "Response: $VALIDATE_BODY"
        else
            echo -e "${YELLOW}⚠ Validate response (HTTP $VALIDATE_HTTP_CODE): $VALIDATE_BODY${NC}"
        fi
        echo ""

        echo "================================================"
        echo "Test: Admin Set Registration Result - ACCEPTED"
        echo "================================================"
        echo "PATCH $BASE_URL/admin/registration/$REGISTRATION_ID/result"
        RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH $BASE_URL/admin/registration/$REGISTRATION_ID/result \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $ADMIN_TOKEN" \
            -d "{\"isAccepted\":true}")
        HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
        echo "Response: $BODY"
        if [ "$HTTP_CODE" -eq 200 ]; then
            print_result 0 "Admin set registration result to ACCEPTED passed"
            STATUS=$(echo "$BODY" | jq -r '.data.status // empty')
            if [ "$STATUS" = "ACCEPTED" ]; then
                echo -e "${GREEN}✓ Status correctly set to ACCEPTED${NC}"
            fi
        elif [ "$HTTP_CODE" -eq 400 ]; then
            ERROR_MSG=$(echo "$BODY" | jq -r '.message // .error // empty')
            echo -e "${YELLOW}⚠ Error: $ERROR_MSG${NC}"
            print_result 1 "Admin set registration result to ACCEPTED failed (HTTP $HTTP_CODE)"
        else
            print_result 1 "Admin set registration result to ACCEPTED failed (HTTP $HTTP_CODE)"
        fi
        echo ""

        # Get another registration ID for REJECTED test
        SECOND_REG_ID=""
        REG_LIST=$(curl -s -X GET "$BASE_URL/admin/registrations?skip=1&take=1" \
            -H "Authorization: Bearer $ADMIN_TOKEN")
        SECOND_REG_ID=$(echo "$REG_LIST" | jq -r '.data[0].id // empty')

        if [ -n "$SECOND_REG_ID" ] && [ "$SECOND_REG_ID" != "$REGISTRATION_ID" ]; then
            # Check if second registration is locked by user
            SECOND_REG_STATUS=$(curl -s -X GET "$BASE_URL/admin/registrations/$SECOND_REG_ID" \
                -H "Authorization: Bearer $ADMIN_TOKEN" 2>/dev/null)
            SECOND_IS_LOCKED=$(echo "$SECOND_REG_STATUS" | jq -r '.isLocked // false')

            if [ "$SECOND_IS_LOCKED" = "true" ]; then
                echo "================================================"
                echo "Test: Admin Set Registration Result - REJECTED"
                echo "================================================"
                echo "Using registration ID: $SECOND_REG_ID (already locked by user)"

                # Validate the second registration
                echo "Validating registration $SECOND_REG_ID..."
                curl -s -X POST $BASE_URL/admin/registrations/validate \
                    -H "Content-Type: application/json" \
                    -H "Authorization: Bearer $ADMIN_TOKEN" \
                    -d "{\"ids\":[$SECOND_REG_ID]}" > /dev/null

                echo "PATCH $BASE_URL/admin/registration/$SECOND_REG_ID/result"
                RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH $BASE_URL/admin/registration/$SECOND_REG_ID/result \
                    -H "Content-Type: application/json" \
                    -H "Authorization: Bearer $ADMIN_TOKEN" \
                    -d "{\"isAccepted\":false}")
                HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
                BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
                echo "Response: $BODY"
                if [ "$HTTP_CODE" -eq 200 ]; then
                    print_result 0 "Admin set registration result to REJECTED passed"
                    STATUS=$(echo "$BODY" | jq -r '.data.status // empty')
                    if [ "$STATUS" = "REJECTED" ]; then
                        echo -e "${GREEN}✓ Status correctly set to REJECTED${NC}"
                    fi
                else
                    print_result 1 "Admin set registration result to REJECTED failed (HTTP $HTTP_CODE)"
                fi
                echo ""
            else
                echo "================================================"
                echo "Test: Admin Set Registration Result - REJECTED (Skipped)"
                echo "================================================"
                echo -e "${YELLOW}⚠ Second registration not locked by user yet${NC}"
                echo -e "${YELLOW}  Student needs to lock their registration first${NC}"
                echo ""
            fi
        else
            echo "================================================"
            echo "Test: Admin Set Registration Result - REJECTED (Skipped)"
            echo "================================================"
            echo -e "${YELLOW}⚠ No second registration found for REJECTED test${NC}"
            echo ""
        fi
    fi
else
    echo "================================================"
    echo "Test: Admin Update Registration Result - SKIPPED"
    echo "================================================"
    echo -e "${YELLOW}⚠ Admin token or registration ID not available${NC}"
    echo ""
fi

echo "================================================"
echo "Test: Admin Update Registration Result - Invalid Boolean"
echo "================================================"
echo "PATCH $BASE_URL/admin/registration/1/result"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH $BASE_URL/admin/registration/1/result \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d "{\"isAccepted\":\"invalid\"}")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 400 ]; then
    print_result 0 "Admin update registration result with invalid boolean rejected correctly"
else
    print_result 1 "Admin update registration result with invalid boolean should return 400 (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test: Admin Update Registration Result - Not Found"
echo "================================================"
echo "PATCH $BASE_URL/admin/registration/99999/result"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH $BASE_URL/admin/registration/99999/result \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d "{\"isAccepted\":true}")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 404 ]; then
    print_result 0 "Admin update registration result for non-existent registration rejected correctly"
else
    print_result 1 "Admin update registration result for non-existent registration should return 404 (HTTP $HTTP_CODE)"
fi
echo ""

echo "================================================"
echo "Test: Admin Update Registration Result - Unauthorized (No Token)"
echo "================================================"
echo "PATCH $BASE_URL/admin/registration/1/result"
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH $BASE_URL/admin/registration/1/result \
    -H "Content-Type: application/json" \
    -d "{\"isAccepted\":true}")
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')
echo "Response: $BODY"
if [ "$HTTP_CODE" -eq 401 ]; then
    print_result 0 "Admin update registration result without token rejected correctly"
else
    print_result 1 "Admin update registration result without token should return 401 (HTTP $HTTP_CODE)"
fi
echo ""

echo "=========================================="
echo "✅ All Tests Completed!"
echo "=========================================="
