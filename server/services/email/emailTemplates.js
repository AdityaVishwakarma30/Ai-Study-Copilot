function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapBrandedEmail({ title, preheader, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f6f2e9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e1d1a;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f6f2e9;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;width:100%;background-color:#ffffff;border:2px solid #1e1d1a;border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#f4efe4;border-bottom:1.5px solid #e4ddd0;padding:20px 26px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="width:40px;">
                    <div style="width:34px;height:34px;line-height:34px;text-align:center;background-color:#fff7cc;border:2px solid #1e1d1a;border-radius:10px;font-weight:800;font-size:15px;color:#1e1d1a;">
                      SC
                    </div>
                  </td>
                  <td valign="middle" style="padding-left:10px;">
                    <div style="font-size:17px;font-weight:800;color:#1e1d1a;line-height:1.2;">AI Study Copilot</div>
                    <div style="font-size:12px;color:#7b7569;margin-top:2px;">Your notes in. Your study plan out.</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 26px 24px;background-color:#fffdf9;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#fbf8f1;border-top:1.5px dashed #e4ddd0;padding:18px 26px;text-align:center;">
              <div style="font-size:13px;font-weight:700;color:#1e1d1a;">Team AI Study Copilot</div>
              <div style="font-size:12px;color:#7b7569;margin-top:4px;">
                Built for focused college &amp; MCA revision.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildOtpVerificationEmail({ name, otp }) {
  const firstName = escapeHtml((name || 'Student').trim().split(/\s+/)[0]);
  const safeOtp = escapeHtml(otp);

  const bodyHtml = `
    <div style="display:inline-block;background-color:#eef5fe;border:1px solid #9ec2f7;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;color:#2563eb;margin-bottom:14px;">
      Email Verification
    </div>
    <h1 style="margin:0 0 10px;font-size:24px;font-weight:800;color:#1e1d1a;line-height:1.25;">
      Verify Your Email
    </h1>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#4c483f;">
      Hi ${firstName}, welcome to <strong>AI Study Copilot</strong>! Use the 6-digit verification code below to confirm your email address and activate your study workspace.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:20px 0;">
      <tr>
        <td align="center" style="background-color:#fff7cc;border:2px solid #1e1d1a;border-radius:12px;padding:18px 16px;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:#7b7569;margin-bottom:6px;">
            Your Verification Code
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#1e1d1a;line-height:1.2;">
            ${safeOtp}
          </div>
          <div style="font-size:12px;font-weight:600;color:#4c483f;margin-top:8px;">
            Expires in 10 minutes
          </div>
        </td>
      </tr>
    </table>

    <div style="background-color:#fff4ee;border:1px solid #f0c2ab;border-radius:10px;padding:12px 14px;font-size:13px;line-height:1.55;color:#7a3314;">
      <strong>Security notice:</strong> Never share this OTP with anyone. Team AI Study Copilot will never ask you for this code. If you didn’t create an account, you can safely ignore this email.
    </div>
  `;

  return {
    subject: 'Verify Your Email — AI Study Copilot',
    html: wrapBrandedEmail({
      title: 'Verify Your Email',
      preheader: `Your AI Study Copilot verification code is ${otp}. It expires in 10 minutes.`,
      bodyHtml,
    }),
    text: `Hi ${name || 'Student'},\n\nVerify Your Email — AI Study Copilot\nYour 6-digit verification code is: ${otp}\nThis code expires in 10 minutes.\n\nSecurity notice: Do not share this OTP with anyone.\n\nTeam AI Study Copilot`,
  };
}

function buildPasswordResetEmail({ name, resetUrl }) {
  const firstName = escapeHtml((name || 'Student').trim().split(/\s+/)[0]);
  const safeUrl = escapeHtml(resetUrl);

  const bodyHtml = `
    <div style="display:inline-block;background-color:#eef8f1;border:1px solid #a7d7b8;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;color:#187944;margin-bottom:14px;">
      Account Security
    </div>
    <h1 style="margin:0 0 10px;font-size:24px;font-weight:800;color:#1e1d1a;line-height:1.25;">
      Reset Your Password
    </h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#4c483f;">
      Hi ${firstName}, we received a request to reset the password for your <strong>AI Study Copilot</strong> account. Click the button below to choose a new password.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0;">
      <tr>
        <td align="center">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#2563eb;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;padding:13px 28px;border-radius:10px;border:2px solid #1e1d1a;">
            Reset Password
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#7b7569;text-align:center;">
      This reset link expires in <strong>15 minutes</strong>.
    </p>

    <div style="background-color:#fbf8f1;border:1px solid #e4ddd0;border-radius:10px;padding:12px 14px;font-size:12px;line-height:1.55;color:#4c483f;margin-bottom:14px;word-break:break-all;">
      <div style="font-weight:700;margin-bottom:4px;">Button not working? Paste this link in your browser:</div>
      <a href="${safeUrl}" style="color:#2563eb;text-decoration:underline;">${safeUrl}</a>
    </div>

    <div style="background-color:#fff4ee;border:1px solid #f0c2ab;border-radius:10px;padding:12px 14px;font-size:13px;line-height:1.55;color:#7a3314;">
      <strong>Didn’t request this?</strong> If you did not ask to reset your password, you can safely ignore this email—your current password will remain unchanged.
    </div>
  `;

  return {
    subject: 'Reset Your Password — AI Study Copilot',
    html: wrapBrandedEmail({
      title: 'Reset Your Password',
      preheader: 'Reset your AI Study Copilot password. This link expires in 15 minutes.',
      bodyHtml,
    }),
    text: `Hi ${name || 'Student'},\n\nReset Your Password — AI Study Copilot\nWe received a request to reset your password. Open the link below within 15 minutes:\n${resetUrl}\n\nIf you did not request a password reset, you can safely ignore this email.\n\nTeam AI Study Copilot`,
  };
}

module.exports = {
  buildOtpVerificationEmail,
  buildPasswordResetEmail,
};
