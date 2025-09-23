const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "Workspace",
  tableName: "workspaces",
  columns: {
    id: {
      primary: true,
      type: "uuid",
      generated: "uuid",
    },
    name: {
      type: "varchar",
      length: 255,
      nullable: false,
    },
    description: {
      type: "text",
      nullable: true,
    },
    industry: {
      type: "varchar",
      length: 255,
      nullable: true,
    },
    address: {
      type: "text",
      nullable: true,
    },
    phone: {
      type: "varchar",
      length: 20,
      nullable: true,
    },
    email: {
      type: "varchar",
      length: 255,
      nullable: true,
    },
    website: {
      type: "varchar",
      length: 255,
      nullable: true,
    },
    logo: {
      type: "varchar",
      length: 500,
      nullable: true,
    },
    isActive: {
      type: "boolean",
      default: true,
    },
    createdAt: {
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP",
    },
    updatedAt: {
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP",
      onUpdate: "CURRENT_TIMESTAMP",
    },
    inviteCode: {
      type: "varchar",
      length: 6,
      nullable: false,
      unique: true,
    },
    invitedMembers: {
      type: "jsonb",
      nullable: true,
      default: null,
    },
    ownerId: {
      type: "uuid",
      nullable: false,
    },
  },
  relations: {
    members: {
      type: "many-to-many",
      target: "User",
      joinTable: {
        name: "user_workspaces",
        joinColumn: {
          name: "workspaceId",
          referencedColumnName: "id",
        },
        inverseJoinColumn: {
          name: "userId",
          referencedColumnName: "id",
        },
      },
    },
  },
});
