const { DataSource } = require('typeorm');
require('dotenv').config();

const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  synchronize: false,
  logging: true,
  ssl: {
    rejectUnauthorized: false
  }
});

async function fixWorkspaceInvitations() {
  try {
    await AppDataSource.initialize();
    console.log('Database connected successfully');

    // Add workspaceId column if it doesn't exist
    try {
      await AppDataSource.query(`
        ALTER TABLE workspace_invitations 
        ADD COLUMN "workspaceId" UUID;
      `);
      console.log('✅ Added workspaceId column');
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('✅ workspaceId column already exists');
      } else {
        console.log('⚠️  Could not add workspaceId column:', error.message);
      }
    }

    // Update existing records with a temporary workspace ID
    await AppDataSource.query(`
      UPDATE workspace_invitations 
      SET "workspaceId" = gen_random_uuid()
      WHERE "workspaceId" IS NULL;
    `);
    console.log('✅ Updated existing records with temporary workspace IDs');

    // Make workspaceId NOT NULL
    await AppDataSource.query(`
      ALTER TABLE workspace_invitations 
      ALTER COLUMN "workspaceId" SET NOT NULL;
    `);
    console.log('✅ Made workspaceId NOT NULL');

    // Add foreign key constraint
    try {
      await AppDataSource.query(`
        ALTER TABLE workspace_invitations 
        ADD CONSTRAINT fk_workspace_invitation_workspace 
        FOREIGN KEY ("workspaceId") REFERENCES workspaces(id) ON DELETE CASCADE;
      `);
      console.log('✅ Added workspace foreign key constraint');
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('✅ Workspace foreign key constraint already exists');
      } else {
        console.log('⚠️  Could not add workspace foreign key:', error.message);
      }
    }

    console.log('✅ workspace_invitations table fixed successfully');

  } catch (error) {
    console.error('❌ Error fixing workspace_invitations table:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
  }
}

// Run the fix
if (require.main === module) {
  fixWorkspaceInvitations()
    .then(() => {
      console.log('Fix completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Fix failed:', error);
      process.exit(1);
    });
}

module.exports = { fixWorkspaceInvitations };