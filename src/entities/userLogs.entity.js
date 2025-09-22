const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "UserLogs",
  "tableName": "user_logs",
  columns: {
    id: {
      primary: true,
      type: "uuid",
      generated: "uuid"
    },
    action: {
      type: "varchar",
      length: 255,
      nullable: false
    },
    details: {
      type: "jsonb",
      nullable: true
    },
    createdAt: {
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP"
    }
  },
  relations: {
    user: {
      type: "many-to-one",
      target: "User",
      JoinColumn: {
        name: "userId"
      },
      nullable: false,
      onDelete: "CASCADE"
    },
    workspace: {
      type: "many-to-one",
      target: "Workspace",
      JoinColumn: {
        name: "workspaceId"
      },
      nullable: true,
      onDelete: "CASCADE"
    }
  }
})