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

async function addWorkspaceInvitationsTable() {
  try {
    await AppDataSource.initialize();
    console.log('Database connected successfully');

    // First, let's check what tables exist
    const tables = await AppDataSource.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log('Existing tables:', tables.map(t => t.table_name));

    // Create workspace_invitations table (without foreign keys for now)
    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS workspace_invitations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('admin', 'user')),
        "userType" VARCHAR(50) DEFAULT 'technician' CHECK ("userType" IN ('owner', 'technician')),
        permissions JSONB DEFAULT '{}',
        "invitationToken" VARCHAR(255) NOT NULL UNIQUE,
        status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),
        "expiresAt" TIMESTAMP NOT NULL,
        "acceptedAt" TIMESTAMP NULL,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "workspaceId" UUID NOT NULL,
        "invitedById" UUID NOT NULL,
        "acceptedById" UUID NULL
      );
    `);

    // Add foreign key constraints if the referenced tables exist
    const hasUsers = tables.some(t => t.table_name === 'users');

    if (hasUsers) {
      try {
        await AppDataSource.query(`
          ALTER TABLE workspace_invitations 
          ADD CONSTRAINT fk_workspace_invitation_invited_by 
          FOREIGN KEY ("invitedById") REFERENCES users(id) ON DELETE CASCADE;
        `);
        console.log('✅ Added invited_by foreign key constraint');
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log('✅ invited_by foreign key constraint already exists');
        } else {
          console.log('⚠️  Could not add invited_by foreign key:', error.message);
        }
      }

      try {
        await AppDataSource.query(`
          ALTER TABLE workspace_invitations 
          ADD CONSTRAINT fk_workspace_invitation_accepted_by 
          FOREIGN KEY ("acceptedById") REFERENCES users(id) ON DELETE SET NULL;
        `);
        console.log('✅ Added accepted_by foreign key constraint');
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log('✅ accepted_by foreign key constraint already exists');
        } else {
          console.log('⚠️  Could not add accepted_by foreign key:', error.message);
        }
      }
    } else {
      console.log('⚠️  Skipped user foreign keys (users table not found)');
    }

    // Create indexes
    await AppDataSource.query(`
      CREATE INDEX IF NOT EXISTS IDX_WORKSPACE_INVITATION_EMAIL 
        ON workspace_invitations(email);
    `);

    await AppDataSource.query(`
      CREATE INDEX IF NOT EXISTS IDX_WORKSPACE_INVITATION_TOKEN 
        ON workspace_invitations("invitationToken");
    `);

    await AppDataSource.query(`
      CREATE INDEX IF NOT EXISTS IDX_WORKSPACE_INVITATION_STATUS 
        ON workspace_invitations(status);
    `);

    // Create trigger for updated_at
    await AppDataSource.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW."updatedAt" = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    await AppDataSource.query(`
      DROP TRIGGER IF EXISTS update_workspace_invitations_updated_at ON workspace_invitations;
      CREATE TRIGGER update_workspace_invitations_updated_at
        BEFORE UPDATE ON workspace_invitations
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    console.log('✅ workspace_invitations table created successfully');
    console.log('✅ Indexes created successfully');
    console.log('✅ Triggers created successfully');

  } catch (error) {
    console.error('❌ Error creating workspace_invitations table:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
  }
}

// Run the migration
if (require.main === module) {
  addWorkspaceInvitationsTable()
    .then(() => {
      console.log('Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { addWorkspaceInvitationsTable };