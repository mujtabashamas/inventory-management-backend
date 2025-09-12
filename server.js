require("dotenv").config();
require("reflect-metadata");

const { connectPostgres } = require("./src/services/postgres.service");
const appService = require("./src/services/app.service");

const startService = async () => {
  try {
    // Connect to PostgreSQL
    await connectPostgres();
    console.log(`[${process.env.NODE_ENV || 'development'}] - PostgreSQL Connected`);

    // Start Express App
    await appService.start();
  } catch (error) {
    console.error(`[${process.env.NODE_ENV || 'development'}] - Initialization Error:`, error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections & exceptions globally
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

// Start the application
startService();