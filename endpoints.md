# API Endpoints

## GET `/health`

**Summary**: Health check

### Responses

- **200**: Server is healthy
  - Content-Type `application/json`:
    ```json
    {
      "type": "object",
      "properties": {
        "status": {
          "type": "string"
        },
        "timestamp": {
          "type": "string"
        }
      }
    }
    ```
---

## POST `/auth/request-verification`

**Summary**: Request email verification OTP

### Request Body Fields

- **Content-Type**: `application/json`
  - `email` (string - format: email) **[REQUIRED]**

### Responses

- **200**: Verification code sent
- **400**: Bad request
---

## POST `/auth/verify-code`

**Summary**: Verify email code

### Request Body Fields

- **Content-Type**: `application/json`
  - `email` (string - format: email) **[REQUIRED]**
  - `code` (string) **[REQUIRED]**

### Responses

- **200**: Email verified
- **400**: Bad request
---

## POST `/api/auth/sign-up/email`

**Summary**: Register new user (BetterAuth)

### Request Body Fields

- **Content-Type**: `application/json`
  - `email` (string - format: email) **[REQUIRED]**
  - `password` (string) **[REQUIRED]**
  - `name` (string) **[REQUIRED]**: Display name for the user
  - `role` (string) : User role (defaults to guest)

### Responses

- **200**: User registered and signed in successfully. Returns session token and user data.
  - Content-Type `application/json`:
    ```json
    {
      "type": "object",
      "properties": {
        "token": {
          "type": "string",
          "description": "Session token for BearerAuth"
        },
        "user": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "email": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "role": {
              "type": "string"
            }
          }
        }
      }
    }
    ```
- **400**: Bad request (e.g. email already registered)
---

## POST `/api/auth/sign-in/email`

**Summary**: User login (BetterAuth)

### Request Body Fields

- **Content-Type**: `application/json`
  - `email` (string - format: email) **[REQUIRED]**
  - `password` (string) **[REQUIRED]**

### Responses

- **200**: Login successful. Returns session token and user data.
  - Content-Type `application/json`:
    ```json
    {
      "type": "object",
      "properties": {
        "token": {
          "type": "string",
          "description": "Session token for BearerAuth"
        },
        "user": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "email": {
              "type": "string"
            },
            "role": {
              "type": "string"
            }
          }
        }
      }
    }
    ```
- **401**: Invalid credentials
---

## POST `/api/auth/sign-out`

**Summary**: Sign out (BetterAuth)

### Responses

- **200**: Signed out successfully
---

## GET `/api/auth/session`

**Summary**: Get current session (BetterAuth)

### Responses

- **200**: Session data
  - Content-Type `application/json`:
    ```json
    {
      "type": "object",
      "properties": {
        "session": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "userId": {
              "type": "string"
            },
            "expiresAt": {
              "type": "string",
              "format": "date-time"
            }
          }
        },
        "user": {
          "type": "object",
          "properties": {
            "id": {
              "type": "string"
            },
            "email": {
              "type": "string"
            },
            "name": {
              "type": "string"
            },
            "role": {
              "type": "string"
            }
          }
        }
      }
    }
    ```
- **401**: No active session
---

## POST `/auth/forgot-password`

**Summary**: Request password reset email

### Request Body Fields

- **Content-Type**: `application/json`
  - `email` (string - format: email) **[REQUIRED]**: The email address of the account
  - `redirectTo` (string) : Optional URL where the user will be redirected after clicking the reset link

### Responses

- **200**: Password reset email sent (if account exists)
  - Content-Type `application/json`:
    ```json
    {
      "type": "object",
      "properties": {
        "success": {
          "type": "boolean",
          "example": true
        },
        "message": {
          "type": "string",
          "example": "If an account with that email exists, a password-reset link has been sent."
        }
      }
    }
    ```
- **400**: Email is required
---

## POST `/auth/reset-password`

**Summary**: Reset password using token

### Request Body Fields

- **Content-Type**: `application/json`
  - `token` (string) **[REQUIRED]**: The password-reset token from the email link
  - `newPassword` (string) **[REQUIRED]**: The new password (min 8 characters)

### Responses

- **200**: Password reset successful
  - Content-Type `application/json`:
    ```json
    {
      "type": "object",
      "properties": {
        "success": {
          "type": "boolean",
          "example": true
        },
        "message": {
          "type": "string",
          "example": "Password has been reset successfully"
        }
      }
    }
    ```
- **400**: Token and new password are required
- **401**: Invalid or expired token
---

## GET `/auth/profile`

**Summary**: Get user profile

### Responses

- **200**: User profile data
- **401**: Unauthorized
---

## POST `/auth/refresh-token`

**Summary**: Refresh authentication token

### Responses

- **200**: Token refreshed
- **401**: Unauthorized
---

## GET `/auth/registration/sections`

**Summary**: Get registration sections

### Responses

- **200**: List of registration sections
- **401**: Unauthorized
---

## GET `/auth/registration/section/{sectionId}`

**Summary**: Get specific registration section

### Responses

- **200**: Section details
- **404**: Section not found
---

## POST `/auth/registration/section/{sectionId}/save`

**Summary**: Save registration section data

### Request Body Fields

- **Content-Type**: `application/json`
  - `data` (object) 

### Responses

- **200**: Data saved successfully
- **400**: Bad request
---

## GET `/user/profile`

**Summary**: Get user profile details

### Responses

- **200**: User profile
- **401**: Unauthorized
---

## PUT `/user/phone`

**Summary**: Update phone number

### Responses

- **200**: Phone updated
- **400**: Bad request
---

## POST `/user/profile-picture`

**Summary**: Upload profile picture

### Request Body Fields

- **Content-Type**: `multipart/form-data`
  - `profilePicture` (string - format: binary) 

### Responses

- **200**: Profile picture uploaded
- **400**: Bad request
---

## GET `/user/profile-picture`

**Summary**: Get profile picture

### Responses

- **200**: Profile picture
- **404**: Not found
---

## DELETE `/user/profile-picture`

**Summary**: Delete profile picture

### Responses

- **200**: Picture deleted
- **404**: Not found
---

## GET `/admissiondata/{type}`

**Summary**: Get personal/admission data

### Responses

- **200**: Personal data
- **401**: Unauthorized
---

## PUT `/admissiondata/{type}`

**Summary**: Update personal/admission data

### Responses

- **200**: Data updated
- **400**: Bad request
---

## GET `/admissiondata/locked`

**Summary**: Get personal data lock status

### Responses

- **200**: Lock status
- **401**: Unauthorized
---

## PUT `/admissiondata/lock`

**Summary**: Lock personal data

### Responses

- **200**: Data locked
- **400**: Bad request
---

## POST `/admissiondata/generate-pdf`

**Summary**: Generate PDF of personal data

### Responses

- **200**: PDF generated
- **400**: Bad request
---

## GET `/admin/registrations`

**Summary**: Get all registrations

### Responses

- **200**: List of registrations
- **401**: Unauthorized
---

## GET `/admin/registrations/{id}`

**Summary**: Get registration details

### Responses

- **200**: Registration details
- **404**: Not found
---

## GET `/api/payment-registration`

**Summary**: Get payment records

### Responses

- **200**: List of payments
- **401**: Unauthorized
---

## GET `/admin/lectures`

**Summary**: List all lectures

### Responses

- **200**: List of lectures with pagination
- **401**: Unauthorized
---

## POST `/admin/lectures`

**Summary**: Create a new lecture

### Request Body Fields

- **Content-Type**: `application/json`
  - `name` (string) **[REQUIRED]**
  - `code` (string) 
  - `description` (string) 
  - `semester` (integer) 
  - `credits` (integer) 

### Responses

- **201**: Lecture created successfully
- **400**: Bad request
- **401**: Unauthorized
---

## GET `/admin/lectures/{id}`

**Summary**: Get lecture details

### Responses

- **200**: Lecture details
- **401**: Unauthorized
- **404**: Lecture not found
---

## PUT `/admin/lectures/{id}`

**Summary**: Update lecture

### Responses

- **200**: Lecture updated successfully
- **400**: Bad request
- **404**: Lecture not found
---

## DELETE `/admin/lectures/{id}`

**Summary**: Delete lecture (soft delete)

### Responses

- **200**: Lecture deleted successfully
- **404**: Lecture not found
---

## GET `/admin/lectures/{id}/lecturers`

**Summary**: List lecturers assigned to lecture

### Responses

- **200**: List of lecturers
- **404**: Lecture not found
---

## POST `/admin/lectures/{id}/lecturers`

**Summary**: Assign lecturer to lecture

### Request Body Fields

- **Content-Type**: `application/json`
  - `lecturerId` (integer) **[REQUIRED]**

### Responses

- **201**: Lecturer assigned successfully
- **404**: Lecture or lecturer not found
- **409**: Lecturer already assigned
---

## DELETE `/admin/lectures/{id}/lecturers/{lecturerId}`

**Summary**: Remove lecturer from lecture

### Responses

- **200**: Lecturer removed successfully
- **404**: Lecturer not found in lecture
---

## GET `/admin/lectures/{id}/students`

**Summary**: List students in lecture

### Responses

- **200**: List of students with pagination
- **404**: Lecture not found
---

## POST `/admin/lectures/{id}/students`

**Summary**: Add student to lecture

### Request Body Fields

- **Content-Type**: `application/json`
  - `studentId` (integer) **[REQUIRED]**

### Responses

- **201**: Student added successfully
- **404**: Lecture or student not found
- **409**: Student already enrolled
---

## DELETE `/admin/lectures/{id}/students/{studentId}`

**Summary**: Remove student from lecture

### Responses

- **200**: Student removed successfully
- **404**: Student not found in lecture
---

## GET `/admin/lectures/{id}/attendance`

**Summary**: Get lecture attendance records

### Responses

- **200**: Attendance records
- **404**: Lecture not found
---

## GET `/admin/users`

**Summary**: List all users

### Responses

- **200**: List of users with pagination
- **401**: Unauthorized
---

## GET `/admin/users/{id}`

**Summary**: Get user details

### Responses

- **200**: User details
- **404**: User not found
---

## PATCH `/admin/users/{id}/role`

**Summary**: Change user role

### Responses

- **200**: User role updated
- **400**: Invalid role
- **404**: User not found
---

## PATCH `/admin/users/{id}/status`

**Summary**: Activate or deactivate user

### Responses

- **200**: User status updated
- **400**: Invalid status
- **404**: User not found
---

## POST `/admin/users/{id}/reset-password`

**Summary**: Reset user password

### Responses

- **200**: Password reset email sent
- **404**: User not found
- **422**: User has no credential account
---

## GET `/admin/lecturers`

**Summary**: List all lecturers

### Responses

- **200**: List of lecturers with pagination
- **401**: Unauthorized
---

## POST `/admin/lecturers`

**Summary**: Create a new lecturer account

### Request Body Fields

- **Content-Type**: `application/json`
  - `email` (string - format: email) **[REQUIRED]**
  - `fullName` (string) **[REQUIRED]**
  - `nip` (string) **[REQUIRED]**
  - `nik` (string) **[REQUIRED]**
  - `phoneNumber` (string) **[REQUIRED]**
  - `faculty` (string) **[REQUIRED]**
  - `course` (string) **[REQUIRED]**
  - `academics` (string) **[REQUIRED]**
  - `tempPassword` (string) 

### Responses

- **201**: Lecturer created successfully
- **400**: Missing required fields
- **409**: Email already registered
---

## GET `/admin/lecturers/{id}`

**Summary**: Get lecturer details

### Responses

- **200**: Lecturer details
- **404**: Lecturer not found
---

## PUT `/admin/lecturers/{id}`

**Summary**: Update lecturer profile

### Responses

- **200**: Lecturer updated successfully
- **404**: Lecturer not found
---

## PATCH `/admin/lecturers/{id}/deactivate`

**Summary**: Deactivate lecturer

### Responses

- **200**: Lecturer deactivated
- **404**: Lecturer not found
---

## PATCH `/admin/lecturers/{id}/reactivate`

**Summary**: Reactivate lecturer

### Responses

- **200**: Lecturer reactivated
- **404**: Lecturer not found
---

## GET `/lecturer/assistants`

**Summary**: List all assistant lecturers

### Responses

- **200**: List of assistant lecturers
- **401**: Unauthorized
---

## POST `/lecturer/assistants/assign`

**Summary**: Assign student as assistant lecturer

### Request Body Fields

- **Content-Type**: `application/json`
  - `studentUserId` (integer) **[REQUIRED]**

### Responses

- **200**: Student assigned as assistant lecturer
- **400**: Invalid student ID
- **404**: Student not found
- **422**: Student is not eligible for assignment
---

## DELETE `/lecturer/assistants/remove`

**Summary**: Remove assistant lecturer role from user

### Responses

- **200**: Assistant lecturer role removed
- **400**: Invalid student ID
- **404**: User not found
- **422**: User is not an assistant lecturer
---

## POST `/courses`

**Summary**: Create a new course

### Request Body Fields

- **Content-Type**: `application/json`
  - `title` (string) **[REQUIRED]**
  - `description` (string) 
  - `classId` (integer) **[REQUIRED]**: ID of the class this course belongs to

### Responses

- **201**: Course created successfully
- **400**: Bad request
- **404**: Class not found
---

## GET `/courses`

**Summary**: List courses

### Responses

- **200**: List of courses with pagination
---

## GET `/courses/{id}`

**Summary**: Get course details with assignments

### Responses

- **200**: Course details
- **404**: Course not found
---

## PUT `/courses/{id}`

**Summary**: Update course

### Responses

- **200**: Course updated
- **404**: Course not found
---

## DELETE `/courses/{id}`

**Summary**: Delete course (soft delete)

### Responses

- **200**: Course deleted
- **404**: Course not found
---

## GET `/courses/student/my-courses`

**Summary**: Get enrolled courses (student)

### Responses

- **200**: List of enrolled courses
- **404**: Student record not found
---

## POST `/assignments`

**Summary**: Create a new assignment

### Request Body Fields

- **Content-Type**: `application/json`
  - `title` (string) **[REQUIRED]**
  - `description` (string) 
  - `courseId` (integer) **[REQUIRED]**
  - `dueDate` (string - format: date-time) 
  - `maxScore` (integer) 

### Responses

- **201**: Assignment created
- **400**: Bad request
- **404**: Course not found
---

## GET `/assignments/course/{courseId}`

**Summary**: List assignments for a course

### Responses

- **200**: List of assignments
- **404**: Course not found
---

## GET `/assignments/{id}`

**Summary**: Get assignment details

### Responses

- **200**: Assignment details
- **404**: Assignment not found
---

## PUT `/assignments/{id}`

**Summary**: Update assignment

### Responses

- **200**: Assignment updated
- **404**: Assignment not found
---

## DELETE `/assignments/{id}`

**Summary**: Delete assignment (soft delete)

### Responses

- **200**: Assignment deleted
- **404**: Assignment not found
---

## GET `/assignments/{id}/submissions`

**Summary**: List submissions for an assignment (admin/lecturer)

### Responses

- **200**: List of submissions
- **404**: Assignment not found
---

## PATCH `/assignments/submissions/{submissionId}/grade`

**Summary**: Grade a submission (admin/lecturer)

### Responses

- **200**: Submission graded
- **400**: Invalid score
- **404**: Submission not found
---

## POST `/assignments/{id}/submit`

**Summary**: Submit assignment (student)

### Request Body Fields

- **Content-Type**: `multipart/form-data`
  - `content` (string) : Text content of the submission
  - `file` (string - format: binary) : File attachment
- **Content-Type**: `application/json`
  - `content` (string) 
  - `fileUrl` (string) 

### Responses

- **200**: Assignment submitted
- **400**: Deadline passed
- **403**: Student not enrolled
- **404**: Assignment or student not found
---

## GET `/assignments/{id}/my-submission`

**Summary**: View own submission (student)

### Responses

- **200**: Submission data (or null if not submitted)
- **404**: Student not found
---

