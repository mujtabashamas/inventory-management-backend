const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "Storeroom",
  tableName: "storerooms",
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
    workspaceId: {
      type: "uuid",
      nullable: false,
    },
    createdAt: {
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP",
    },
  },
  relations: {
    workspace: {
      type: "many-to-one",
      target: "Workspace",
      joinColumn: {
        name: "workspaceId",
        referencedColumnName: "id",
      },
      onDelete: "CASCADE", // if workspace deleted, delete storerooms
    },
    locations: {
      type: "one-to-many",
      target: "Location",
      inverseSide: "storeroom",
    },
  },
});
