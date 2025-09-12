# Password Reset API Documentation

## Overview

This document describes the forgot password and reset password functionality added to the INVENTORY backend.

## New API Endpoints

### 1. Forgot Password

**POST** `/api/auth/forgot-password`

Initiates a password reset process by sending a reset token to the user's email.

**Request Body:**

```json
{
  "email": "user@example.com"
}
```

**Response:**

```json
{
  "message": "If an account with that email exists, we have sent a password reset link",
  "data": true,
  "error": null
}
```

**Status Codes:**

- `200` - Success (always returns 200 for security, even if email doesn't exist)
- `400` - Validation error
- `500` - Email service error

### 2. Reset Password

**POST** `/api/auth/reset-password`

Resets the user's password using a valid reset token.

**Request Body:**

```json
{
  "token": "reset_token_from_email",
  "password": "REDACTED"
}
```

**Response:**

```json
{
  "message": "Password reset successful",
  "data": true,
  "error": null
}
```

**Status Codes:**

- `200` - Password reset successful
- `400` - Invalid/expired token or validation error
- `500` - Server error

## Database Changes

### User Entity Updates

Added the following fields to the User entity:

- `resetPasswordToken` (varchar, nullable) - Stores the password reset token
- `resetPasswordExpires` (timestamp, nullable) - Token expiration time

## Environment Variables

Add these to your `.env` file for email functionality:

```env
# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=user@example.com
EMAIL_PASS=your_app_password
EMAIL_FROM=user@example.com
FRONTEND_URL=http://localhost:3000
```

## Security Features

1. **Token Expiration**: Reset tokens expire after 10 minutes
2. **Single Use**: Tokens are cleared after successful password reset
3. **Email Obfuscation**: API doesn't reveal if an email exists in the system
4. **Secure Token Generation**: Uses crypto.randomBytes for token generation

## Installation

Install the required dependency:

```bash
npm install nodemailer
```

## Email Setup

### Gmail Setup

1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password for nodemailer
3. Use the App Password in the `EMAIL_PASS` environment variable

### Other Email Providers

Update the `EMAIL_HOST` and `EMAIL_PORT` in your `.env` file according to your email provider's SMTP settings.

## Frontend Integration

The reset password email contains a link to:

```
{FRONTEND_URL}/reset-password?token={resetToken}
```

Your frontend should:

1. Extract the token from the URL
2. Show a password reset form
3. Submit the token and new password to `/api/auth/reset-password`

## Error Handling

All endpoints follow the standard API response format:

```json
{
  "message": "Human readable message",
  "data": "Response data or boolean",
  "error": "Error message or null"
}
```
