# Workspace Invitation API Documentation

## Overview

This document describes the workspace invitation workflow where both existing and new users receive invitation emails and can join workspaces through email invites.

## Workflow

1. **Owner sends invitation** → Creates invitation record + sends email
2. **User receives email** → Clicks invitation link
3. **User views invitation** → Sees workspace details (no auth required)
4. **User accepts invitation** → Must be logged in, joins workspace

## API Endpoints

### 1. Send Workspace Invitation

**POST** `/api/users/workspace/:workspaceId/invite`

**Headers:**

```
Authorization: Bearer <token>
```

**Body:**

```json
{
  "email": "user@example.com",
  "role": "user", // optional, defaults to "user"
  "permissions": {} // optional, defaults to {}
}
```

**Response:**

```json
{
  "message": "Invitation sent successfully",
  "invitation": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user",
    "status": "pending",
    "expiresAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Get Invitation Details (Public)

**GET** `/api/invitations/:token`

**Response:**

```json
{
  "invitation": {
    "email": "user@example.com",
    "role": "user",
    "workspace": {
      "name": "My Workspace",
      "description": "Workspace description"
    },
    "invitedBy": {
      "name": "John Doe",
      "email": "john@example.com"
    },
    "expiresAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 3. Accept Invitation

**POST** `/api/invitations/:token/accept`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "message": "Invitation accepted successfully",
  "workspace": {
    "id": "uuid",
    "name": "My Workspace",
    "description": "Workspace description"
  },
  "role": "user"
}
```

### 4. Get Workspace Invitations (Owner Only)

**GET** `/api/invitations/workspace/:workspaceId`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "invitations": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "role": "user",
      "status": "pending",
      "expiresAt": "2024-01-01T00:00:00.000Z",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "invitedBy": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      }
    }
  ]
}
```

### 5. Cancel Invitation (Owner Only)

**DELETE** `/api/invitations/workspace/:workspaceId/:invitationId`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "message": "Invitation cancelled successfully"
}
```

## Email Template

The invitation email includes:

- Workspace name and description
- Inviter's name
- Role being assigned
- "Accept Invitation" button with token
- Expiration notice (7 days)

## Database Schema

### workspace_invitations table

```sql
CREATE TABLE workspace_invitations (
  id UUID PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  userType VARCHAR(50) DEFAULT 'technician',
  permissions JSONB DEFAULT '{}',
  invitationToken VARCHAR(255) NOT NULL UNIQUE,
  status VARCHAR(50) DEFAULT 'pending',
  expiresAt TIMESTAMP NOT NULL,
  acceptedAt TIMESTAMP NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  workspaceId UUID NOT NULL,
  invitedById UUID NOT NULL,
  acceptedById UUID NULL
);
```

## Frontend Integration

### Invitation Flow

1. User clicks email link: `/invitation/:token`
2. Frontend calls GET `/api/invitations/:token` to show preview
3. If user not logged in, redirect to login with return URL
4. After login, call POST `/api/invitations/:token/accept`
5. Redirect to workspace dashboard

### Owner Dashboard

1. Show pending invitations: GET `/api/invitations/workspace/:workspaceId`
2. Send new invitations: POST `/api/users/workspace/:workspaceId/invite`
3. Cancel invitations: DELETE `/api/invitations/workspace/:workspaceId/:invitationId`

## Error Handling

- **404**: Invalid or expired invitation token
- **403**: Email mismatch or not workspace owner
- **400**: User already in workspace or pending invitation exists
- **500**: Server error (email sending failed, database error)

## Security Features

- Invitations expire after 7 days
- Unique tokens prevent guessing
- Email verification ensures correct recipient
- Owner-only invitation management
- Automatic cleanup of expired invitations (can be added as cron job)
