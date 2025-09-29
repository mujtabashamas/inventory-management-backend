const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "Location", // 👈 entity name (required)
  tableName: "locations", // optional, otherwise defaults to "location"
  columns: {
    // 👈 wrap all columns under "columns"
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
    type: {
      type: "varchar",
      length: 255,
      nullable: false,
    },
    description: {
      type: "text",
      nullable: true,
    },
    image: {
      type: "varchar",
      length: 2550000,
      nullable: true,
    },
    storeroomId: {
      type: "uuid",
      nullable: false,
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
  },
  relations: {
    storeroom: {
      type: "many-to-one",
      target: "Storeroom", // must match the other entity's "name"
      joinColumn: {
        name: "storeroomId",
        referencedColumnName: "id",
      },
      onDelete: "CASCADE",
    },
    items: {
      type: "one-to-many",
      target: "Item",
      inverseSide: "location",
    },
  },
});
