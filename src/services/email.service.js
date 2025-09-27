const { Resend } = require("resend");
const CONSTANTS = require("../constants");

const resend = new Resend(CONSTANTS.RESEND_API_KEY);

/**
 * Generic email sender
 * Skips sending when NODE_ENV === 'development'
 */
async function sendEmail(to, subject, html) {
  // if (CONSTANTS.NODE_ENV === 'development') {
  //   console.log(`[DEV MODE] Skipping email to: ${to}, subject: ${subject}`);
  //   return { success: true, data: null };
  // }

  try {
    const { data, error } = await resend.emails.send({
      from: "INVENTORY Team <team@example.com>",
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error("Resend email error:", error);
      return { success: false, error: error.message };
    }

    console.log("Email sent successfully:", data);
    return { success: true, data };
  } catch (error) {
    console.error("Email sending failed:", error);
    return { success: false, error: error.message };
  }
}

async function sendPasswordResetEmail(email, resetToken) {
  const resetUrl = `${
    process.env.FRONTEND_URL || "http://localhost:3000"
  }/reset-password?token=${resetToken}`;
  const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 50%, #008C8C 100%); padding: 30px; border-radius: 15px; text-align: center; margin-bottom: 20px;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 16px; height: 112px;">
              <div style="height: 80px; width: 80px; background-color: #F7C948; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border: 4px solid #fff;">
                <img
                  alt="INVENTORY Logo"
                  loading="lazy"
                  width="48"
                  height="48"
                  style="height: 48px; width: 48px; object-fit: contain;"
                  src="/logo.webp"
                />
              </div>
              <h1 style="color: white; font-size: 36px; margin: 0; font-weight: bold;">
                INVENTORY
              </h1>
            </div>
            <p style="color: #E0F7F7; margin: 10px 0 0 0; font-size: 14px; letter-spacing: 1px;">Simple Indirect Inventory Management Software</p>
          </div>

          <div style="background-color: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #1E3A5F; font-size: 24px; margin-bottom: 20px;">Password Reset Code</h2>

            <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
              You requested a password reset. Use the 6-digit code below to reset your password, or click the button to open the reset page:
            </p>

            <div style="text-align: center; margin: 20px 0;">
              <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 100%); color: white; padding: 14px 35px; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 28px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); letter-spacing: 4px;">
                ${resetToken}
              </div>
            </div>

           <!--
           <div style="text-align: center; margin: 20px 0;">
              <a href="${resetUrl}" 
                 style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 100%); color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 500; font-size: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                Reset Password
              </a>
            </div>
           -->

            <div style="background-color: #F7F9FC; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #008C8C;">
              <p style="color: #1E3A5F; margin: 0; font-size: 14px;">
                <strong>Important:</strong> This code/link will expire in 10 minutes for your security.
              </p>
            </div>

            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
            </p>

            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px; border-top: 1px solid #E6E6E6; padding-top: 20px;">
              Best regards,<br>
              <strong>The INVENTORY Team</strong>
            </p>
          </div>

          <div style="text-align: center; margin-top: 20px;">
            <p style="color: #666; font-size: 12px;">
              This email was sent in response to a password reset request for your INVENTORY account.
            </p>
          </div>
        </div>
      `;

  return await sendEmail(email, "Password Reset Code - INVENTORY", html);
}

async function sendLoginVerificationEmail(email, verificationCode) {
  const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 50%, #008C8C 100%); padding: 30px; border-radius: 15px; text-align: center; margin-bottom: 20px;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 16px; height: 112px;">
              <div style="height: 80px; width: 80px; background-color: #F7C948; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border: 4px solid #fff;">
                <img
                  alt="INVENTORY Logo"
                  loading="lazy"
                  width="48"
                  height="48"
                  style="height: 48px; width: 48px; object-fit: contain;"
                  src="/logo.webp"
                />
              </div>
              <h1 style="color: white; font-size: 36px; margin: 0; font-weight: bold;">
                INVENTORY
              </h1>
            </div>
            <p style="color: #E0F7F7; margin: 10px 0 0 0; font-size: 14px; letter-spacing: 1px;">Simple Indirect Inventory Management Software</p>
          </div>
          
          <div style="background-color: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #1E3A5F; font-size: 24px; margin-bottom: 20px;">Login Verification</h2>
            
            <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
              Someone is trying to sign in to your INVENTORY account. Use the verification code below to complete your login:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 100%); color: white; padding: 14px 35px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 500; font-size: 22px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); letter-spacing: 3px;">
                ${verificationCode}
              </div>
            </div>
            
            <div style="background-color: #F7F9FC; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #008C8C;">
              <p style="color: #1E3A5F; margin: 0; font-size: 14px;">
                <strong>Important:</strong> This code will expire in 10 minutes for your security.
              </p>
            </div>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              If you didn't try to sign in, you can safely ignore this email. For extra security, consider changing your password.
            </p>
            
            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px; border-top: 1px solid #E6E6E6; padding-top: 20px;">
              Best regards,<br>
              <strong>The INVENTORY Team</strong>
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 20px;">
            <p style="color: #666; font-size: 12px;">
              This email was sent in response to a login attempt for your INVENTORY account.
            </p>
          </div>
        </div>
      `;

  return await sendEmail(email, "Login Verification Code - INVENTORY", html);
}

async function sendWelcomeEmail(email, firstName) {
  const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 50%, #008C8C 100%); padding: 30px; border-radius: 15px; text-align: center; margin-bottom: 20px;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 16px; height: 112px;">
              <div style="height: 80px; width: 80px; background-color: #F7C948; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border: 4px solid #fff;">
                <img
                  alt="INVENTORY Logo"
                  loading="lazy"
                  width="48"
                  height="48"
                  style="height: 48px; width: 48px; object-fit: contain;"
                  src="/logo.webp"
                />
              </div>
              <h1 style="color: white; font-size: 36px; margin: 0; font-weight: bold;">
                INVENTORY
              </h1>
            </div>
            <p style="color: #E0F7F7; margin: 10px 0 0 0; font-size: 14px; letter-spacing: 1px;">Simple Indirect Inventory Management Software</p>
          </div>

          <div style="background-color: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #1E3A5F; font-size: 24px; margin-bottom: 20px;">Welcome to INVENTORY${
              firstName ? `, ${firstName}` : ""
            }! 🎉</h2>

            <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
              We’re excited to have you on board. Your account has been created successfully, and you’re ready to start managing your inventory with ease.
            </p>

            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              Here’s what you can do next:
            </p>
            <ul style="color: #333; font-size: 14px; line-height: 1.6; margin: 0 0 20px 20px;">
              <li>Set up your first inventory list</li>
              <li>Invite your team members</li>
              <li>Explore our features to save time and reduce errors</li>
            </ul>

            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px; border-top: 1px solid #E6E6E6; padding-top: 20px;">
              Best regards,<br>
              <strong>The INVENTORY Team</strong>
            </p>
          </div>

          <div style="text-align: center; margin-top: 20px;">
            <p style="color: #666; font-size: 12px;">
              You’re receiving this email because you created a new INVENTORY account.
            </p>
          </div>
        </div>
      `;

  return await sendEmail(email, "Welcome to INVENTORY 🎉", html);
}

async function sendEmailVerificationEmail(email, verificationCode) {
  const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 50%, #008C8C 100%); padding: 30px; border-radius: 15px; text-align: center; margin-bottom: 20px;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 16px; height: 112px;">
              <div style="height: 80px; width: 80px; background-color: #F7C948; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border: 4px solid #fff;">
                <img
                  alt="INVENTORY Logo"
                  loading="lazy"
                  width="48"
                  height="48"
                  style="height: 48px; width: 48px; object-fit: contain;"
                  src="/logo.webp"
                />
              </div>
              <h1 style="color: white; font-size: 36px; margin: 0; font-weight: bold;">
                INVENTORY
              </h1>
            </div>
            <p style="color: #E0F7F7; margin: 10px 0 0 0; font-size: 14px; letter-spacing: 1px;">Simple Indirect Inventory Management Software</p>
          </div>
          
          <div style="background-color: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #1E3A5F; font-size: 24px; margin-bottom: 20px;">Email Verification</h2>   
            <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
              Thank you for registering with INVENTORY! Please use the verification code below to verify your email address and complete your registration:
            </p>
            <div style="text-align: center; margin: 30px 0;">
              <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 100%); color: white; padding: 14px 35px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 500; font-size: 22px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); letter-spacing: 3px;">
                ${verificationCode}
              </div>
            </div>
            <div style="background-color: #F7F9FC; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="color: #1E3A5F; margin: 0; font-size: 14px;">
                <strong>Important:</strong> This code will expire in 10 minutes for your security.
              </p>
            </div>
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              If you didn't create an account, please ignore this email. Your email will not be verified.
            </p>
            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px; border-top: 1px solid #E6E6E6; padding-top: 20px;">
              Best regards,<br>
              <strong>The INVENTORY Team</strong>
            </p>
          </div>
          <div style="text-align: center; margin-top: 20px;">
            <p style="color: #666; font-size: 12px;">
              This email was sent in response to a registration request for your INVENTORY account.
            </p>
          </div>
        </div>
      `;

  return await sendEmail(email, "Email Verification Code - INVENTORY", html);
}

async function sendWorkspaceInvitationEmail(
  email,
  workspaceName,
  inviterEmail,
  invitationToken,
  userRole
) {
  const invitationUrl = `${
    process.env.FRONTEND_URL || "http://localhost:3000"
  }/register?invitation=${invitationToken}&role=${userRole}`;

  const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
          <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 50%, #008C8C 100%); padding: 30px; border-radius: 15px; text-align: center; margin-bottom: 20px;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 16px; height: 112px;">
              <div style="height: 80px; width: 80px; background-color: #F7C948; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border: 4px solid #fff;">
                <img
                  alt="INVENTORY Logo"
                  loading="lazy"
                  width="48"
                  height="48"
                  style="height: 48px; width: 48px; object-fit: contain;"
                  src="/logo.webp"
                />
              </div>
              <h1 style="color: white; font-size: 36px; margin: 0; font-weight: bold;">
                INVENTORY
              </h1>
            </div>
            <p style="color: #E0F7F7; margin: 10px 0 0 0; font-size: 14px; letter-spacing: 1px;">Simple Indirect Inventory Management Software</p>
          </div>

          <div style="background-color: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="color: #1E3A5F; font-size: 24px; margin-bottom: 20px;">You're Invited to Join ${workspaceName}! 🎉</h2>

            <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
              <strong>${inviterEmail}</strong> has invited you to join the <strong>${workspaceName}</strong> workspace as ${userRole} on INVENTORY</strong>.
            </p>

            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              INVENTORY is a powerful inventory management system that helps teams track and manage their inventory efficiently. You'll be able to:
            </p>
            
            <ul style="color: #333; font-size: 14px; line-height: 1.6; margin: 0 0 20px 20px;">
              <li>Manage inventory items and track quantities</li>
              <li>Collaborate with your team members</li>
              <li>Generate reports and insights</li>
              <li>Access real-time inventory data</li>
            </ul>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${invitationUrl}" 
                 style="background: linear-gradient(135deg, #1E3A5F 0%, #2C4A7A 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 500; font-size: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                Accept Invitation
              </a>
              <p style="color: #666; font-size: 14px;">
                Your workspace code is: <strong>${invitationToken}</strong>
              </p>
            </div>

            <div style="background-color: #F7F9FC; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #008C8C;">
              <p style="color: #1E3A5F; margin: 0; font-size: 14px;">
                <strong>Note:</strong> This invitation will expire in 7 days. You'll need to log in to your INVENTORY account to accept the invitation.
              </p>
            </div>

            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              If you have any questions about this invitation, please contact <strong>${inviterEmail}</strong> directly.
            </p>

            <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px; border-top: 1px solid #E6E6E6; padding-top: 20px;">
              Best regards,<br>
              <strong>The INVENTORY Team</strong>
            </p>
          </div>

          <div style="text-align: center; margin-top: 20px;">
            <p style="color: #666; font-size: 12px;">
              This email was sent because you were invited to join a workspace on INVENTORY.
            </p>
          </div>
        </div>
      `;

  return await sendEmail(
    email,
    `You're invited to join ${workspaceName} on INVENTORY`,
    html
  );
}

module.exports = {
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendEmailVerificationEmail,
  sendLoginVerificationEmail,
  sendWorkspaceInvitationEmail,
};
