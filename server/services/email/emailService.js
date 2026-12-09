const nodemailer = require('nodemailer');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { buildOtpVerificationEmail, buildPasswordResetEmail } = require('./emailTemplates');

let cachedTransporter = null;
let cachedCredsKey = '';

function getTransporter() {
  const user = (env.emailUser || '').trim();
  const pass = (env.emailAppPassword || '').trim();

  if (!user || !pass) {
    throw new ApiError(
      503,
      'Email service is not configured. Add EMAIL_USER and EMAIL_APP_PASSWORD to server/.env and restart the backend.'
    );
  }

  const credsKey = `${user}:${pass}`;
  if (!cachedTransporter || cachedCredsKey !== credsKey) {
    cachedTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
    cachedCredsKey = credsKey;
  }

  return { transporter: cachedTransporter, fromAddress: user };
}

async function sendEmail({ to, subject, html, text }) {
  const { transporter, fromAddress } = getTransporter();

  try {
    console.log('[EMAIL] Sending email to:', to);

    const info = await transporter.sendMail({
      from: `"AI Study Copilot" <${fromAddress}>`,
      to,
      subject,
      html,
      text,
    });

    console.log('[EMAIL] Email sent successfully:', info.messageId);
  } catch (err) {
    console.error('[EMAIL] Sending failed:', err.message);

    if (err instanceof ApiError) throw err;

    throw new ApiError(
      502,
      'Could not send email right now. Please verify email configuration or try again shortly.'
    );
  }
}

async function sendOtpEmail({ to, name, otp }) {
  const mail = buildOtpVerificationEmail({ name, otp });
  await sendEmail({ to, ...mail });
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const mail = buildPasswordResetEmail({ name, resetUrl });
  await sendEmail({ to, ...mail });
}

module.exports = {
  sendOtpEmail,
  sendPasswordResetEmail,
};
