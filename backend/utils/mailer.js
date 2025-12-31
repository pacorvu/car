import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

export const sendEmail = async (to, subject, text) => {
  try {
    // If credentials are not set, log only
    if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
        console.log('---------------------------------------------------');
        console.log(`[MOCK EMAIL] To: ${to}`);
        console.log(`[MOCK EMAIL] Subject: ${subject}`);
        console.log(`[MOCK EMAIL] Body: ${text}`);
        console.log('---------------------------------------------------');
        console.log('Configure SMTP_EMAIL and SMTP_PASSWORD in .env to send real emails.');
        return { message: 'Mock email sent (check console)' };
    }

    const mailOptions = {
      from: process.env.SMTP_EMAIL,
      to,
      subject,
      text,
    };

    const info = await transporter.sendMail(mailOptions);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};
