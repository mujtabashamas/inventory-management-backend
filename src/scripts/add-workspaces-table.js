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

async function addWorkspacesTable() {
  try {
    await AppDataSource.initialize();
    console.log('Database connected successfully');

    // Create workspaces table
    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS workspaces (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        industry VARCHAR(255),
        address TEXT,
        phone VARCHAR(20),
        email VARCHAR(255),
        website VARCHAR(255),
        logo VARCHAR(500),
        "isActive" BOOLEAN DEFAULT true,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "ownerId" UUID NOT NULL,
        
        CONSTRAINT fk_workspace_owner 
          FOREIGN KEY ("ownerId") REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    // Create indexes
    await AppDataSource.query(`
      CREATE INDEX IF NOT EXISTS IDX_WORKSPACE_NAME 
        ON workspaces(name);
    `);

    await AppDataSource.query(`
      CREATE INDEX IF NOT EXISTS IDX_WORKSPACE_OWNER 
        ON workspaces("ownerId");
    `);

    // Create trigger for updated_at
    await AppDataSource.query(`
      DROP TRIGGER IF EXISTS update_workspaces_updated_at ON workspaces;
      CREATE TRIGGER update_workspaces_updated_at
        BEFORE UPDATE ON workspaces
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    // Now add the workspace foreign key constraint to workspace_invitations if it doesn't exist
    try {
      await AppDataSource.query(`
        ALTER TABLE workspace_invitations 
        ADD CONSTRAINT fk_workspace_invitation_workspace 
        FOREIGN KEY ("workspaceId") REFERENCES workspaces(id) ON DELETE CASCADE;
      `);
      console.log('✅ Added workspace foreign key constraint to workspace_invitations');
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('✅ Workspace foreign key constraint already exists');
      } else {
        console.log('⚠️  Could not add workspace foreign key:', error.message);
      }
    }

    console.log('✅ workspaces table created successfully');
    console.log('✅ Indexes created successfully');
    console.log('✅ Triggers created successfully');

  } catch (error) {
    console.error('❌ Error creating workspaces table:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
  }
}

// Run the migration
if (require.main === module) {
  addWorkspacesTable()
    .then(() => {
      console.log('Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { addWorkspacesTable };