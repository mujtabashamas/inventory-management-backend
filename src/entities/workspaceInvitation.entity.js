const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "WorkspaceInvitation",
  tableName: "workspace_invitations",
  columns: {
    id: {
      primary: true,
      type: "uuid",
      generated: "uuid"
    },
    email: {
      type: "varchar",
      length: 255,
      nullable: false
    },
    role: {
      type: "enum",
      enum: ["admin", "user"],
      default: "user"
    },
    userType: {
      type: "enum",
      enum: ["owner", "technician"],
      default: "technician"
    },
    permissions: {
      type: "jsonb",
      nullable: true,
      default: {}
    },
    invitationToken: {
      type: "varchar",
      length: 255,
      nullable: false,
      unique: true
    },
    status: {
      type: "enum",
      enum: ["pending", "accepted", "expired", "cancelled"],
      default: "pending"
    },
    expiresAt: {
      type: "timestamp",
      nullable: false
    },
    acceptedAt: {
      type: "timestamp",
      nullable: true
    },
    createdAt: {
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP"
    },
    updatedAt: {
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP",
      onUpdate: "CURRENT_TIMESTAMP"
    },
    workspaceId: {
      type: "uuid",
      nullable: false
    }
  },
  relations: {
    invitedBy: {
      type: "many-to-one",
      target: "User",
      joinColumn: {
        name: "invitedById"
      },
      nullable: false,
      onDelete: "CASCADE"
    },
    acceptedBy: {
      type: "many-to-one",
      target: "User",
      joinColumn: {
        name: "acceptedById"
      },
      nullable: true,
      onDelete: "SET NULL"
    },
    workspace: {
      type: "many-to-one",
      target: "Workspace",
      joinColumn: {
        name: "workspaceId"
      },
      nullable: false,
      onDelete: "CASCADE"
    }
  },
  indices: [
    {
      name: "IDX_WORKSPACE_INVITATION_EMAIL",
      columns: ["email"]
    },
    {
      name: "IDX_WORKSPACE_INVITATION_TOKEN",
      columns: ["invitationToken"]
    },
    {
      name: "IDX_WORKSPACE_INVITATION_STATUS",
      columns: ["status"]
    },
    {
      name: "IDX_WORKSPACE_INVITATION_WORKSPACE",
      columns: ["workspaceId"]
    }
  ]
});