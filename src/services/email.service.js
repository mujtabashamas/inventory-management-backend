const { Resend } = require('resend');

class EmailService {
  constructor() {
    // Only initialize Resend if API key is provided
    if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 're_demo_key_placeholder') {
      this.resend = new Resend(process.env.RESEND_API_KEY);
      this.isConfigured = true;
    } else {
      console.warn('⚠️  RESEND_API_KEY not configured. Email functionality will be disabled.');
      this.isConfigured = false;
    }
  }

  async sendPasswordResetEmail(email, resetToken) {
    // Skip email sending if not configured
    if (!this.isConfigured) {
      console.log('📧 Email not configured. Password reset email skipped for:', email);
      console.log('🔗 Reset URL would be:', `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`);
      return { success: true, message: 'Email functionality disabled in development' };
    }

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

    try {
      const { data, error } = await this.resend.emails.send({
        from: process.env.EMAIL_FROM || 'INVENTORY Team <team@example.com>',
        to: [email],
        subject: 'Password Reset Request - INVENTORY',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #333; margin: 0;">INVENTORY</h1>
            </div>
            
            <h2 style="color: #333; margin-bottom: 20px;">Password Reset Request</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              You have requested to reset your password. Click the button below to reset your password:
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="font-size: 20px; font-weight: 600; color: #333; margin-bottom: 16px;">Your password reset code</div>
              <div style="display: inline-block; background: #f7f7f7; padding: 12px 18px; border-radius: 8px; letter-spacing: 6px; font-size: 24px; font-weight: 700;">
                ${resetToken}
              </div>
              <div style="margin-top: 18px; font-size: 14px; color: #666;">Enter this code in the app to reset your password.</div>
            </div>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 10px;">
              <strong>This link will expire in 10 minutes.</strong>
            </p>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
            </p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #999; font-size: 14px; margin: 0;">
              Best regards,<br>
              The INVENTORY Team
            </p>
          </div>
        `,
      });

      if (error) {
        console.error('Resend email error:', error);
        return { success: false, error: error.message };
      }

      console.log('Password reset email sent successfully:', data);
      return { success: true, data };
    } catch (error) {
      console.error('Email sending failed:', error);
      return { success: false, error: error.message };
    }
  }

  async sendEmailVerification(email, verificationToken) {
    // Skip email sending if not configured
    if (!this.isConfigured) {
      console.log('📧 Email not configured. Verification email skipped for:', email);
      console.log('🔗 Verification URL would be:', `${process.env.FRONTEND_URL || 'http://localhost:3000'}/email-verification?token=${verificationToken}&email=${encodeURIComponent(email)}`);
      return { success: true, message: 'Email functionality disabled in development' };
    }

  const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/email-verification?token=${verificationToken}&email=${encodeURIComponent(email)}`;

  // If the verificationToken is a 6-digit numeric code, show it prominently in the email
  const isSixDigitCode = typeof verificationToken === 'string' && /^\d{6}$/.test(verificationToken);
    try {
      const { data, error } = await this.resend.emails.send({
        from: process.env.EMAIL_FROM || 'INVENTORY Team <team@example.com>',
        to: [email],
        subject: 'Verify Your Email Address - INVENTORY',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #333; margin: 0;">INVENTORY</h1>
            </div>
            
            <h2 style="color: #333; margin-bottom: 20px;">Welcome to INVENTORY!</h2>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              Thank you for signing up! Please verify your email address to complete your account setup.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <div style="font-size: 20px; font-weight: 600; color: #333; margin-bottom: 16px;">Your verification code</div>
              <div style="display: inline-block; background: #f7f7f7; padding: 12px 18px; border-radius: 8px; letter-spacing: 6px; font-size: 24px; font-weight: 700;">
                ${verificationToken}
              </div>
              <div style="margin-top: 18px; font-size: 14px; color: #666;">Enter this code in the app to verify your email.</div>
            </div>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 10px;">
              <strong>This link will expire in 24 hours.</strong>
            </p>
            
            <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
              If you didn't create an account with INVENTORY, please ignore this email.
            </p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #999; font-size: 14px; margin: 0;">
              Best regards,<br>
              The INVENTORY Team
            </p>
          </div>
        `,
      });

      if (error) {
        console.error('Resend email verification error:', error);
        return { success: false, error: error.message };
      }

      console.log('Email verification sent successfully:', data);
      return { success: true, data };
    } catch (error) {
      console.error('Email verification sending failed:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();