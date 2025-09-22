const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "Workspace",
  tableName: "workspaces",
  columns: {
    id: {
      primary: true,
      type: "uuid",
      generated: "uuid"
    },
    name: {
      type: "varchar",
      length: 255,
      nullable: false
    },
    description: {
      type: "text",
      nullable: true
    },
    industry: {
      type: "varchar",
      length: 255,
      nullable: true
    },
    address: {
      type: "text",
      nullable: true
    },
    phone: {
      type: "varchar",
      length: 20,
      nullable: true
    },
    email: {
      type: "varchar",
      length: 255,
      nullable: true
    },
    website: {
      type: "varchar",
      length: 255,
      nullable: true
    },
    logo: {
      type: "varchar",
      length: 500,
      nullable: true
    },
    isActive: {
      type: "boolean",
      default: true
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
    inviteCode: {
      type: "varchar",
      length: 6,
      nullable: false,
      unique: true
    },
    invitedMembers: {
      type: "jsonb",
      nullable: true
    },
    ownerId: {
      type: "uuid",
      nullable: false
    }
  },
  relations: {
    // The owner of this workspace
    owner: {
      type: "many-to-one", // Changed to many-to-one to avoid circular reference
      target: "User",
      joinColumn: {
        name: "ownerId",
        referencedColumnName: "id"
      },
      nullable: false,
      onDelete: "CASCADE"
    },
    // Members of this workspace
    members: {
      type: "many-to-many",
      target: "User",
      joinTable: {
        name: "user_workspaces",
        joinColumn: {
          name: "workspaceId",
          referencedColumnName: "id"
        },
        inverseJoinColumn: {
          name: "userId",
          referencedColumnName: "id"
        }
      }
    }
  }
});