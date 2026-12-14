const nodemailer = require('nodemailer');

const transporter = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

// Never lets an email failure break the request.
async function sendMail({ to, subject, text }) {
  const from = process.env.MAIL_FROM || 'Job Board <no-reply@jobboard.local>';
  if (!transporter) {
    console.log(`\n[email – SMTP not configured]\nTo: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  try {
    await transporter.sendMail({ from, to, subject, text });
  } catch (e) {
    console.error('Email failed:', e.message);
  }
}

module.exports = { sendMail };
