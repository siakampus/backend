# User Profile Management API

This API provides endpoints for managing user profile information, specifically phone numbers and profile pictures.

## Endpoints

### 1. Get User Profile

**GET** `/user/profile`

Retrieves current user profile information including phone number and profile picture.

**Headers:**

- `Authorization: Bearer <token>`

**Response:**

```json
{
  "message": "Profile retrieved successfully",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "student",
    "phoneNumber": "+628123456789",
    "fullName": "John Doe",
    "profilePicture": {
      "id": 1,
      "filename": "profilePicture-1234567890.jpg",
      "originalName": "my-photo.jpg",
      "path": "uploads/profilePicture-1234567890.jpg",
      "uploadedAt": "2023-01-01T10:00:00.000Z"
    },
    "createdAt": "2023-01-01T10:00:00.000Z",
    "updatedAt": "2023-01-01T10:00:00.000Z"
  }
}
```

### 2. Update Phone Number

**PUT** `/user/phone`

Updates the user's phone number.

**Headers:**

- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**

```json
{
  "phoneNumber": "+628123456789"
}
```

**Response:**

```json
{
  "message": "Phone number updated successfully",
  "phoneNumber": "+628123456789"
}
```

**Validation:**

- Phone number must be 10-15 digits
- Can include +, spaces, hyphens, and parentheses
- Cannot be empty

**Error Responses:**

- `400`: Invalid phone number format
- `403`: Data locked (cannot modify locked profile data)
- `404`: User registration data not found

### 3. Upload Profile Picture

**POST** `/user/profile-picture`

Uploads or updates the user's profile picture.

**Headers:**

- `Authorization: Bearer <token>`

**Request:**

- Content-Type: `multipart/form-data`
- File field name: `profilePicture`

**File Requirements:**

- Formats: JPEG, JPG, PNG only
- Maximum size: 5MB
- Replaces existing profile picture if one exists

**Response:**

```json
{
  "message": "Profile picture uploaded successfully",
  "profilePicture": {
    "id": 1,
    "filename": "profilePicture-1234567890.jpg",
    "originalName": "my-photo.jpg",
    "path": "uploads/profilePicture-1234567890.jpg",
    "size": 1048576,
    "uploadedAt": "2023-01-01T10:00:00.000Z"
  }
}
```

**Error Responses:**

- `400`: No file uploaded, invalid file type, or file too large

### 4. Get Profile Picture

**GET** `/user/profile-picture`

Retrieves the user's profile picture file.

**Headers:**

- `Authorization: Bearer <token>`

**Response:**

- Content-Type: `image/jpeg`, `image/png`, etc.
- File content (binary)

**Error Responses:**

- `404`: Profile picture not found or file missing from server

### 5. Delete Profile Picture

**DELETE** `/user/profile-picture`

Removes the user's profile picture.

**Headers:**

- `Authorization: Bearer <token>`

**Response:**

```json
{
  "message": "Profile picture deleted successfully"
}
```

**Error Responses:**

- `404`: Profile picture not found

## Usage Examples

### cURL Examples

#### Get Profile

```bash
curl -X GET http://localhost:8000/user/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Update Phone Number

```bash
curl -X PUT http://localhost:8000/user/phone \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "+628123456789"}'
```

#### Upload Profile Picture

```bash
curl -X POST http://localhost:8000/user/profile-picture \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "profilePicture=@/path/to/your/photo.jpg"
```

#### Get Profile Picture

```bash
curl -X GET http://localhost:8000/user/profile-picture \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -o profile_picture.jpg
```

#### Delete Profile Picture

```bash
curl -X DELETE http://localhost:8000/user/profile-picture \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Security & Validation

### Authentication

All endpoints require JWT authentication via the `Authorization: Bearer <token>` header.

### Phone Number Validation

- Format: Must match pattern `/^[+]?[0-9\s\-\(\)]{10,15}$/`
- Length: 10-15 digits (excluding formatting characters)
- Examples: `+628123456789`, `(021) 1234-5678`, `08123456789`

### Profile Picture Validation

- **File Types**: Only JPEG, JPG, PNG allowed
- **File Size**: Maximum 5MB
- **Automatic Replacement**: Uploading a new picture removes the old one
- **Storage**: Files stored in `uploads/` directory with unique names

### Data Locking

Phone number updates respect the registration data lock status. If a user's registration data is locked, phone number updates will be rejected with a 403 error.

### File Management

- Profile pictures are automatically deleted from the filesystem when replaced or removed
- File metadata is stored in the `file_metadata` table with `documentType: 'profile_picture'`
- Only the most recent profile picture per user is maintained

## Integration Notes

### Database Schema

The endpoints use existing database tables:

- `users`: Basic user information and email
- `registration_data`: Extended user data including phone numbers
- `file_metadata`: File upload tracking and metadata

### Service Dependencies

- `personalDataService`: Handles phone number updates with validation and lock checks
- `upload middleware`: Handles multipart file uploads with validation
- `authenticateJWT middleware`: Validates JWT tokens and adds user info to request

### File Storage

Profile pictures are stored in the `uploads/` directory, which should be:

- Writable by the application
- Served statically via the `/uploads` route
- Backed up as part of your data backup strategy

## Error Handling

All endpoints return consistent error responses:

```json
{
  "error": "Error Type",
  "message": "Detailed error message"
}
```

Common HTTP status codes:

- `200`: Success
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (missing/invalid token)
- `403`: Forbidden (data locked)
- `404`: Not Found
- `500`: Internal Server Error
