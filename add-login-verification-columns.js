const { AppDataSource } = require("./src/services/postgres.service");

async function addLoginVerificationColumns() {
  try {
    await AppDataSource.initialize();

    const queryRunner = AppDataSource.createQueryRunner();

    // Check if columns exist
    const checkColumns = await queryRunner.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND column_name IN ('loginVerificationCode', 'loginVerificationExpires')
    `);

    console.log('Existing columns:', checkColumns);

    // Add loginVerificationCode column if it doesn't exist
    const hasCodeColumn = checkColumns.some(col => col.column_name === 'loginVerificationCode');
    if (!hasCodeColumn) {
      await queryRunner.query(`
        ALTER TABLE users 
        ADD COLUMN "loginVerificationCode" varchar(6)
      `);
      console.log('Added loginVerificationCode column');
    } else {
      console.log('loginVerificationCode column already exists');
    }

    // Add loginVerificationExpires column if it doesn't exist
    const hasExpiresColumn = checkColumns.some(col => col.column_name === 'loginVerificationExpires');
    if (!hasExpiresColumn) {
      await queryRunner.query(`
        ALTER TABLE users 
        ADD COLUMN "loginVerificationExpires" timestamp
      `);
      console.log('Added loginVerificationExpires column');
    } else {
      console.log('loginVerificationExpires column already exists');
    }

    await queryRunner.release();
    await AppDataSource.destroy();

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

addLoginVerificationColumns();