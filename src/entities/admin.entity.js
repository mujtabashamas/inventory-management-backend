const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "Admin",
  tableName: "admins",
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
    createdAt: {
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP"
    }
  },
  indices: [
    {
      name: "IDX_ADMIN_EMAIL",
      columns: ["email"]
    }
  ]
});
