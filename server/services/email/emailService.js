const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { buildOtpVerificationEmail, buildPasswordResetEmail } = require('./emailTemplates');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT_MS = 15000;

function getBrevoConfig() {
  const apiKey = (env.brevoApiKey || '').trim();
  const senderEmail = (env.brevoSenderEmail || env.emailUser || '').trim();
  const senderName = (env.brevoSenderName || 'AI Study Copilot').trim();

  if (!apiKey || !senderEmail) {
    throw new ApiError(
      503,
      'Email service is not configured. Add BREVO_API_KEY and BREVO_SENDER_EMAIL (or EMAIL_USER) to server/.env and restart the backend.'
    );
  }

  return { apiKey, senderEmail, senderName };
}

async function sendEmail({ to, subject, html, text }) {
  const { apiKey, senderEmail, senderName } = getBrevoConfig();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    console.log('[EMAIL] Sending email to:', to);

    const response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: controller.signal,
    });

    const responseData = await response.json().catch(() => ({}));

    if (!response.ok) {
      const detail = responseData?.message || response.statusText || 'Unknown provider error';
      console.error(`[EMAIL] Sending failed: HTTP ${response.status} - ${detail}`);
      throw new ApiError(
        502,
        'Could not send email right now. Please verify email configuration or try again shortly.'
      );
    }

    console.log('[EMAIL] Email sent successfully:', responseData?.messageId || 'ok');
  } catch (err) {
    if (err instanceof ApiError) throw err;

    const reason = err?.name === 'AbortError' ? 'Request timed out' : err?.message || 'Network error';
    console.error('[EMAIL] Sending failed:', reason);

    throw new ApiError(
      502,
      'Could not send email right now. Please verify email configuration or try again shortly.'
    );
  } finally {
    clearTimeout(timeoutId);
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
