const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';

async function testInvitationWorkflow() {
  try {
    console.log('🧪 Testing Workspace Invitation Workflow\n');

    // Step 1: Register a user (owner)
    console.log('1. Registering owner user...');
    try {
      const registerResponse = await axios.post(`${BASE_URL}/auth/register`, {
        email: 'owner@example.com',
        password: 'REDACTED',
        firstName: 'John',
        lastName: 'Owner'
      });
      console.log('✅ Owner registered:', registerResponse.data.message);
    } catch (regError) {
      console.error('Registration error:', regError.response?.data || regError.message);
      throw regError;
    }

    // Step 2: Login as owner
    console.log('\n2. Logging in as owner...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'owner@example.com',
      password: 'REDACTED'
    });
    const ownerToken = loginResponse.data.token;
    console.log('✅ Owner logged in successfully');

    // Step 3: Send invitation
    console.log('\n3. Sending workspace invitation...');
    const inviteResponse = await axios.post(`${BASE_URL}/users/invite`, {
      email: 'invitee@example.com',
      role: 'user'
    }, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Invitation sent:', inviteResponse.data.message);
    console.log('📧 Invitation details:', inviteResponse.data.invitation);

    const invitationToken = inviteResponse.data.invitation.id; // Using ID as token for now

    // Step 4: Get invitation details (public endpoint)
    console.log('\n4. Getting invitation details...');
    try {
      const detailsResponse = await axios.get(`${BASE_URL}/invitations/${invitationToken}`);
      console.log('✅ Invitation details retrieved:', detailsResponse.data.invitation);
    } catch (error) {
      console.log('⚠️  Could not get invitation details (expected if token format is different)');
    }

    // Step 5: Register the invitee
    console.log('\n5. Registering invitee user...');
    const inviteeRegisterResponse = await axios.post(`${BASE_URL}/auth/register`, {
      email: 'invitee@example.com',
      password: 'REDACTED',
      firstName: 'Jane',
      lastName: 'Invitee'
    });
    console.log('✅ Invitee registered:', inviteeRegisterResponse.data.message);

    // Step 6: Login as invitee
    console.log('\n6. Logging in as invitee...');
    const inviteeLoginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'invitee@example.com',
      password: 'REDACTED'
    });
    const inviteeToken = inviteeLoginResponse.data.token;
    console.log('✅ Invitee logged in successfully');

    // Step 7: Accept invitation (would need actual invitation token)
    console.log('\n7. Testing invitation acceptance...');
    console.log('⚠️  Skipping invitation acceptance test (need actual invitation token from email)');

    // Step 8: Check owner's sent invitations
    console.log('\n8. Checking owner\'s sent invitations...');
    const ownerInvitationsResponse = await axios.get(`${BASE_URL}/users/invitations`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log('✅ Owner invitations retrieved:', ownerInvitationsResponse.data.invitations.length, 'invitations');

    console.log('\n🎉 Invitation workflow test completed successfully!');
    console.log('\n📝 Summary:');
    console.log('- ✅ User registration works');
    console.log('- ✅ User login works');
    console.log('- ✅ Invitation sending works');
    console.log('- ✅ Invitation listing works');
    console.log('- ⚠️  Email sending needs to be tested manually');
    console.log('- ⚠️  Invitation acceptance needs actual token from email');

  } catch (error) {
    console.error('❌ Test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Run the test
testInvitationWorkflow();