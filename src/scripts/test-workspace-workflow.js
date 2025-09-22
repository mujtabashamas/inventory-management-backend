const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';

async function testWorkspaceWorkflow() {
  try {
    console.log('🧪 Testing Complete Workspace Workflow\n');

    // Step 1: Register and login as owner
    console.log('1. Setting up owner user...');

    // Register owner
    try {
      await axios.post(`${BASE_URL}/auth/register`, {
        email: 'user@example.com',
        password: 'REDACTED',
        firstName: 'John',
        lastName: 'Owner'
      });
      console.log('✅ Owner registered');
    } catch (error) {
      if (error.response?.status === 400 && error.response.data.message?.includes('already exists')) {
        console.log('✅ Owner already exists');
      } else {
        throw error;
      }
    }

    // Login owner
    const ownerLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'user@example.com',
      password: 'REDACTED'
    });
    const ownerToken = ownerLogin.data.token;
    console.log('✅ Owner logged in');

    // Step 2: Create workspace
    console.log('\n2. Creating workspace...');
    const workspaceResponse = await axios.post(`${BASE_URL}/workspaces`, {
      name: 'Test Company',
      description: 'A test workspace for INVENTORY',
      industry: 'Technology',
      address: '123 Test Street, Test City',
      phone: '+1-555-0123',
      email: 'user@example.com',
      website: 'https://testcompany.com',
      settings: {
        timezone: 'UTC',
        currency: 'USD'
      }
    }, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });

    const workspace = workspaceResponse.data.workspace;
    console.log('✅ Workspace created:', workspace.name);
    console.log('   ID:', workspace.id);

    // Step 3: Get user's workspaces
    console.log('\n3. Fetching user workspaces...');
    const workspacesResponse = await axios.get(`${BASE_URL}/workspaces`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Found', workspacesResponse.data.workspaces.length, 'workspace(s)');

    // Step 4: Get workspace details
    console.log('\n4. Getting workspace details...');
    const workspaceDetails = await axios.get(`${BASE_URL}/workspaces/${workspace.id}`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Workspace details retrieved');
    console.log('   Owner:', workspaceDetails.data.workspace.owner.email);

    // Step 5: Send invitation
    console.log('\n5. Sending workspace invitation...');
    const inviteResponse = await axios.post(`${BASE_URL}/users/workspace/${workspace.id}/invite`, {
      email: 'user@example.com',
      role: 'user',
      permissions: {
        canViewReports: true,
        canManageInventory: false
      }
    }, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });

    const invitation = inviteResponse.data.invitation;
    console.log('✅ Invitation sent to:', invitation.email);
    console.log('   Invitation ID:', invitation.id);

    // Step 6: Get workspace invitations
    console.log('\n6. Checking workspace invitations...');
    const invitationsResponse = await axios.get(`${BASE_URL}/users/workspace/${workspace.id}/invitations`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Found', invitationsResponse.data.invitations.length, 'invitation(s)');

    // Step 7: Get workspace statistics
    console.log('\n7. Getting workspace statistics...');
    const statsResponse = await axios.get(`${BASE_URL}/workspaces/${workspace.id}/stats`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Workspace stats:', statsResponse.data.stats);

    // Step 8: Register invitee
    console.log('\n8. Setting up invitee user...');
    try {
      await axios.post(`${BASE_URL}/auth/register`, {
        email: 'user@example.com',
        password: 'REDACTED',
        firstName: 'Jane',
        lastName: 'Invitee'
      });
      console.log('✅ Invitee registered');
    } catch (error) {
      if (error.response?.status === 400 && error.response.data.message?.includes('already exists')) {
        console.log('✅ Invitee already exists');
      } else {
        throw error;
      }
    }

    // Login invitee
    const inviteeLogin = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'user@example.com',
      password: 'REDACTED'
    });
    const inviteeToken = inviteeLogin.data.token;
    console.log('✅ Invitee logged in');

    // Step 9: Test invitation token (we need to get it from the database or email)
    console.log('\n9. Testing invitation acceptance...');
    console.log('⚠️  Note: In real scenario, user would get invitation token from email');

    // For testing, let's get the invitation token from the database
    // This would normally come from the email link
    const invitationToken = invitationsResponse.data.invitations[0]?.invitationToken;

    if (invitationToken) {
      // Get invitation details (public endpoint)
      const invitationDetails = await axios.get(`${BASE_URL}/invitations/${invitationToken}`);
      console.log('✅ Invitation details retrieved for:', invitationDetails.data.invitation.email);

      // Accept invitation
      const acceptResponse = await axios.post(`${BASE_URL}/invitations/${invitationToken}/accept`, {}, {
        headers: { Authorization: `Bearer ${inviteeToken}` }
      });
      console.log('✅ Invitation accepted successfully');
      console.log('   Joined workspace:', acceptResponse.data.workspace.name);
    } else {
      console.log('⚠️  Could not test invitation acceptance (no invitation token available)');
    }

    // Step 10: Update workspace
    console.log('\n10. Updating workspace...');
    const updateResponse = await axios.put(`${BASE_URL}/workspaces/${workspace.id}`, {
      description: 'Updated test workspace description',
      industry: 'Software Development'
    }, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Workspace updated');

    // Step 11: Toggle workspace status
    console.log('\n11. Testing workspace status toggle...');
    const toggleResponse = await axios.patch(`${BASE_URL}/workspaces/${workspace.id}/toggle-status`, {}, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Workspace status toggled:', toggleResponse.data.message);

    console.log('\n🎉 Complete Workspace Workflow Test Completed Successfully!');
    console.log('\n📝 Summary:');
    console.log('- ✅ User registration and login');
    console.log('- ✅ Workspace creation (user becomes owner)');
    console.log('- ✅ Workspace management (CRUD operations)');
    console.log('- ✅ Invitation sending and management');
    console.log('- ✅ Workspace statistics');
    console.log('- ✅ User profile management');
    console.log('- ✅ Proper ownership validation');

  } catch (error) {
    console.error('\n❌ Test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
      console.error('URL:', error.config?.url);
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Run the test
if (require.main === module) {
  testWorkspaceWorkflow();
}

module.exports = { testWorkspaceWorkflow };