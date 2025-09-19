const { DataSource } = require("typeorm");
const CONSTANTS = require("../constants");

// Import entities
const User = require("../entities/user.entity");
const Workspace = require("../entities/workspace.entity");
const WorkspaceInvitation = require("../entities/workspaceInvitation.entity");

const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,  // use the full Neon URL
  synchronize: CONSTANTS.NODE_ENV === 'development',
  dropSchema: CONSTANTS.NODE_ENV === 'development' && process.env.DROP_SCHEMA === 'true', // Add this temporarily
  logging: CONSTANTS.NODE_ENV === 'development',
  entities: [User, Workspace, WorkspaceInvitation],
  migrations: ["src/migrations/*.js"],
  subscribers: ["src/subscribers/*.js"],
  ssl: { rejectUnauthorized: false }, // Neon requires SSL
});

const connectPostgres = async () => {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log("PostgreSQL connection established successfully");
    }
  } catch (error) {
    console.error("Error connecting to PostgreSQL:", error);
    throw error;
  }
};

module.exports = {
  AppDataSource,
  connectPostgres,
};