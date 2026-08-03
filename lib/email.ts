import { Resend } from 'resend';
import nodemailer from 'nodemailer';

const resend = process.env.EMAIL_SERVICE_API_KEY ? new Resend(process.env.EMAIL_SERVICE_API_KEY) : null;

// Support Nodemailer SMTP settings as a fallback or alternative
const getTransporter = () => {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return null;
};

export async function sendConfirmationEmail({
  to,
  name,
  workshopTitle,
  qrCode,
  passcode,
  qrDataUrl,
  checkInUrl,
}: {
  to: string;
  name: string;
  workshopTitle: string;
  qrCode: string;
  passcode: string;
  qrDataUrl: string;
  checkInUrl: string;
}) {
  const fromEmail = process.env.EMAIL_FROM || 'onboarding@resend.dev';
  const base64Content = qrDataUrl.split(';base64,').pop() || '';

  const htmlContent = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px;">
      <h2 style="color: #00f2fe; text-align: center;">K{devs} Registration</h2>
      <p>Dear ${name},</p>
      <p>Thank you for registering for <strong>${workshopTitle}</strong>! Your registration is confirmed.</p>
      <p>Your registration ID is: <strong>${qrCode}</strong>.</p>
      <p>Your 4-Digit Passcode to Join is: <strong style="font-size: 22px; color: #00f2fe; letter-spacing: 2px; background: #1a1a1a; padding: 5px 12px; border-radius: 4px;">${passcode}</strong></p>
      <p style="text-align: center; margin: 30px 0;">
        <img src="cid:qrcode" alt="QR Code" style="width: 200px; height: 200px; display: block; margin: 0 auto;" />
      </p>
      <p style="text-align: center;">
        <a href="${checkInUrl}" style="background-color: #00f2fe; color: #000; padding: 10px 20px; text-decoration: none; font-weight: bold; border-radius: 5px;">View Ticket &amp; Timer</a>
      </p>
      <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 20px 0;" />
      <p style="font-size: 12px; color: #666; text-align: center;">
        School of Computer Application, KIIT.
      </p>
    </div>
  `;

  // 1. Try Resend if configured
  if (resend) {
    try {
      await resend.emails.send({
        from: fromEmail,
        to: to,
        subject: `Registration Confirmed - ${workshopTitle}`,
        html: htmlContent,
        attachments: [
          {
            filename: 'qrcode.png',
            content: base64Content,
            cid: 'qrcode',
          } as any,
        ],
      });
      return { success: true, service: 'resend' };
    } catch (error) {
      console.error('Error sending email via Resend:', error);
    }
  }

  // 2. Try Nodemailer SMTP fallback if configured
  const transporter = getTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: fromEmail,
        to: to,
        subject: `Registration Confirmed - ${workshopTitle}`,
        html: htmlContent,
        attachments: [
          {
            filename: 'qrcode.png',
            content: Buffer.from(base64Content, 'base64'),
            cid: 'qrcode',
          },
        ],
      });
      return { success: true, service: 'smtp' };
    } catch (error) {
      console.error('Error sending email via SMTP:', error);
    }
  }

  console.warn('Neither Resend nor Nodemailer SMTP was configured correctly.');
  return { success: false, error: 'No email service configured' };
}
