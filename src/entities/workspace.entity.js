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
    ownerId: {
      type: "uuid",
      nullable: false
    }
  },
  relations: {
    owner: {
      type: "many-to-one",
      target: "User",
      joinColumn: {
        name: "ownerId"
      },
      nullable: false,
      onDelete: "CASCADE"
    }
  },
  indices: [
    {
      name: "IDX_WORKSPACE_NAME",
      columns: ["name"]
    },
    {
      name: "IDX_WORKSPACE_OWNER",
      columns: ["ownerId"]
    }
  ]
});