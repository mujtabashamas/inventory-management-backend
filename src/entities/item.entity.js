const { EntitySchema } = require("typeorm");

module.exports = new EntitySchema({
  name: "Item",
  tableName: "items",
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
    image: {
      type: "varchar",
      length: 2550000,
      nullable: true,
    },
    sku: {
      type: "varchar",
      length: 100,
      unique: true,
      nullable: true, // Stock Keeping Unit (custom code)
    },
    barcode: {
      type: "varchar",
      length: 255,
      unique: true,
      nullable: true,
    },
    quantity: {
      type: "int",
      default: 0,
      nullable: false,
    },
    minQuantity: {
      type: "int",
      default: 0, // trigger re-order alerts
      nullable: false,
    },
    unit: {
      type: "varchar",
      length: 50,
      nullable: false,
    },
    price: {
      type: "decimal",
      precision: 12,
      scale: 2,
      default: 0,
      nullable: false,
    },
    currency: {
      type: "varchar",
      length: 10,
      default: "USD",
      nullable: false,
    },
    qrCode: {
      type: "varchar",
      length: 255,
      nullable: true,
    },
    category: {
      type: "varchar",
      length: 100,
      nullable: true,
    },
    brand: {
      type: "varchar",
      length: 100,
      nullable: true,
    },
    expiryDate: {
      type: "date",
      nullable: true,
    },
    locationId: {
      type: "uuid",
      nullable: false,
    },
    isActive: {
      type: "boolean",
      default: true,
    },
    createdBy: {
      type: "uuid",
      nullable: true, // track user who created the item
    },
    updatedBy: {
      type: "uuid",
      nullable: true, // track user who last updated it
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
    deletedAt: {
      type: "timestamp",
      nullable: true, // for soft delete
    },
  },
  relations: {
    location: {
      type: "many-to-one",
      target: "Location",
      joinColumn: {
        name: "locationId",
        referencedColumnName: "id",
      },
      onDelete: "CASCADE",
    },
  },
});
