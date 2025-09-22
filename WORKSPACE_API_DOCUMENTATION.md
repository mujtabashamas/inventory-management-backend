# Workspace & Invitation API Documentation

## Overview

This API provides comprehensive workspace management and invitation functionality. Users become workspace owners when they create a workspace, and can invite others to join their workspaces.

## Workspace Management

### 1. Create Workspace

**POST** `/api/workspaces`

Creates a new workspace and makes the user an owner.

**Headers:**

```
Authorization: Bearer <token>
```

**Body:**

```json
{
  "name": "My Company",
  "description": "Company workspace for inventory management",
  "industry": "Manufacturing",
  "address": "123 Business St, City, State",
  "phone": "+1-555-0123",
  "email": "user@example.com",
  "website": "https://company.com",
  "settings": {
    "timezone": "UTC",
    "currency": "USD"
  }
}
```

**Response:**

```json
{
  "message": "Workspace created successfully",
  "workspace": {
    "id": "uuid",
    "name": "My Company",
    "description": "Company workspace for inventory management",
    "industry": "Manufacturing",
    "address": "123 Business St, City, State",
    "phone": "+1-555-0123",
    "email": "user@example.com",
    "website": "https://company.com",
    "settings": {
      "timezone": "UTC",
      "currency": "USD"
    },
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Get User's Workspaces

**GET** `/api/workspaces`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "workspaces": [
    {
      "id": "uuid",
      "name": "My Company",
      "description": "Company workspace",
      "industry": "Manufacturing",
      "isActive": true,
      "role": "owner",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### 3. Get Workspace Details

**GET** `/api/workspaces/:workspaceId`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "workspace": {
    "id": "uuid",
    "name": "My Company",
    "description": "Company workspace",
    "industry": "Manufacturing",
    "address": "123 Business St",
    "phone": "+1-555-0123",
    "email": "user@example.com",
    "website": "https://company.com",
    "settings": {},
    "isActive": true,
    "owner": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe"
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4. Update Workspace

**PUT** `/api/workspaces/:workspaceId`

**Headers:**

```
Authorization: Bearer <token>
```

**Body:** (all fields optional)

```json
{
  "name": "Updated Company Name",
  "description": "Updated description",
  "industry": "Technology",
  "address": "456 New St",
  "phone": "+1-555-0456",
  "email": "user@example.com",
  "website": "https://newcompany.com",
  "settings": {
    "timezone": "EST",
    "currency": "USD"
  }
}
```

### 5. Delete Workspace

**DELETE** `/api/workspaces/:workspaceId`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "message": "Workspace deleted successfully"
}
```

### 6. Toggle Workspace Status

**PATCH** `/api/workspaces/:workspaceId/toggle-status`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "message": "Workspace activated successfully",
  "workspace": {
    "id": "uuid",
    "name": "My Company",
    "isActive": true
  }
}
```

### 7. Get Workspace Statistics

**GET** `/api/workspaces/:workspaceId/stats`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "stats": {
    "totalInvitations": 5,
    "pendingInvitations": 2,
    "acceptedInvitations": 3,
    "totalMembers": 4,
    "workspaceAge": 30
  }
}
```

## Invitation Management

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
  "role": "user",
  "permissions": {
    "canViewReports": true,
    "canManageInventory": false
  }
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
    "expiresAt": "2024-01-08T00:00:00.000Z",
    "workspace": {
      "id": "uuid",
      "name": "My Company"
    }
  }
}
```

### 2. Get Workspace Invitations

**GET** `/api/users/workspace/:workspaceId/invitations`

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
      "expiresAt": "2024-01-08T00:00:00.000Z",
      "acceptedAt": null,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "invitedBy": {
        "id": "uuid",
        "email": "user@example.com",
        "firstName": "John",
        "lastName": "Doe"
      },
      "acceptedBy": null
    }
  ]
}
```

### 3. Cancel Invitation

**DELETE** `/api/users/workspace/:workspaceId/invitations/:invitationId`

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

### 4. Get Invitation Details (Public)

**GET** `/api/invitations/:token`

**Response:**

```json
{
  "invitation": {
    "email": "user@example.com",
    "role": "user",
    "workspace": {
      "name": "My Company",
      "description": "Company workspace",
      "industry": "Manufacturing"
    },
    "invitedBy": {
      "name": "John Doe",
      "email": "user@example.com"
    },
    "expiresAt": "2024-01-08T00:00:00.000Z"
  }
}
```

### 5. Accept Invitation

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
    "name": "My Company",
    "description": "Company workspace"
  },
  "role": "user"
}
```

## User Profile Management

### 1. Get User Profile

**GET** `/api/users/profile`

**Headers:**

```
Authorization: Bearer <token>
```

### 2. Update User Profile

**PUT** `/api/users/profile`

**Headers:**

```
Authorization: Bearer <token>
```

**Body:**

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1-555-0123"
}
```

### 3. Change Password

**POST** `/api/users/change-password`

**Headers:**

```
Authorization: Bearer <token>
```

**Body:**

```json
{
  "currentPassword": "REDACTED",
  "newPassword": "REDACTED"
}
```

## Workflow Examples

### Creating a Workspace and Inviting Users

1. **User registers/logs in**

   ```
   POST /api/auth/register
   POST /api/auth/login
   ```

2. **User creates workspace** (becomes owner)

   ```
   POST /api/workspaces
   ```

3. **Owner invites users**

   ```
   POST /api/users/workspace/{workspaceId}/invite
   ```

4. **Invitee receives email and accepts**
   ```
   GET /api/invitations/{token}  (preview)
   POST /api/invitations/{token}/accept
   ```

### Managing Workspace

1. **View workspace details**

   ```
   GET /api/workspaces/{workspaceId}
   ```

2. **Update workspace settings**

   ```
   PUT /api/workspaces/{workspaceId}
   ```

3. **Monitor invitations**

   ```
   GET /api/users/workspace/{workspaceId}/invitations
   ```

4. **View workspace statistics**
   ```
   GET /api/workspaces/{workspaceId}/stats
   ```

## Error Handling

- **400**: Bad request (validation errors, duplicate names, etc.)
- **401**: Unauthorized (invalid or missing token)
- **403**: Forbidden (not workspace owner, email mismatch, etc.)
- **404**: Not found (workspace, invitation, or user not found)
- **500**: Internal server error

## Security Features

- JWT-based authentication
- Workspace ownership validation
- Email verification for invitations
- Invitation token expiration (7 days)
- Role-based permissions
- Secure password handling

## Database Schema

### workspaces

- id (UUID, PK)
- name (VARCHAR, NOT NULL)
- description (TEXT)
- industry (VARCHAR)
- address (TEXT)
- phone (VARCHAR)
- email (VARCHAR)
- website (VARCHAR)
- logo (VARCHAR)
- settings (JSONB)
- isActive (BOOLEAN)
- ownerId (UUID, FK to users)
- createdAt, updatedAt (TIMESTAMP)

### workspace_invitations

- id (UUID, PK)
- email (VARCHAR, NOT NULL)
- role (ENUM)
- userType (ENUM)
- permissions (JSONB)
- invitationToken (VARCHAR, UNIQUE)
- status (ENUM: pending, accepted, expired, cancelled)
- expiresAt (TIMESTAMP)
- acceptedAt (TIMESTAMP)
- workspaceId (UUID, FK to workspaces)
- invitedById (UUID, FK to users)
- acceptedById (UUID, FK to users)
- createdAt, updatedAt (TIMESTAMP)
