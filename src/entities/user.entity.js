const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "User",
  tableName: "users",
  columns: {
    id: {
      primary: true,
      type: "uuid",
      generated: "uuid"
    },
    email: {
      type: "varchar",
      length: 255,
      unique: true,
      nullable: false
    },
    password: {
      type: "varchar",
      length: 255,
      nullable: false
    },
    firstName: {
      type: "varchar",
      length: 100,
      nullable: true
    },
    lastName: {
      type: "varchar",
      length: 100,
      nullable: true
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
    image: {
      type: "varchar",
      length: 500,
      nullable: true
    },
    dateOfBirth: {
      type: "date",
      nullable: true
    },
    phone: {
      type: "varchar",
      length: 20,
      nullable: true
    },
    address: {
      type: "jsonb",
      nullable: true
    },
    preferences: {
      type: "jsonb",
      nullable: true,
      default: {}
    },
    permissions: {
      type: "jsonb",
      nullable: true,
      default: {}
    },
    isOnboarded: {
      type: "boolean",
      default: false
    },
    isPublic: {
      type: "boolean",
      default: true
    },
    isActive: {
      type: "boolean",
      default: true
    },
    isVerified: {
      type: "boolean",
      default: false
    },
    lastLogin: {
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
    resetPasswordToken: {
      type: "varchar",
      length: 255,
      nullable: true
    },
    resetPasswordExpires: {
      type: "timestamp",
      nullable: true
    },
    emailVerificationToken: {
      type: "varchar",
      length: 255,
      nullable: true
    },
    emailVerificationExpires: {
      type: "timestamp",
      nullable: true
    },
    loginVerificationCode: {
      type: "varchar",
      length: 6,
      nullable: true
    },
    loginVerificationExpires: {
      type: "timestamp",
      nullable: true
    }
  },
  relations: {
    // The workspace that the user owns
    ownedWorkspace: {
      type: "one-to-one",
      target: "Workspace",
      inverseSide: "owner",
      nullable: true
    },
    // Workspaces where the user is a member
    workspaces: {
      type: "many-to-many",
      target: "Workspace",
      joinTable: {
        name: "user_workspaces",
        joinColumn: {
          name: "userId",
          referencedColumnName: "id"
        },
        inverseJoinColumn: {
          name: "workspaceId",
          referencedColumnName: "id"
        }
      }
    }
  }
});