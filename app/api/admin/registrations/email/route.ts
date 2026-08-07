import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase-admin';
import nodemailer from 'nodemailer';

async function verifyAdmin(req: NextRequest) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    throw new Error('Unauthorized: Missing token');
  }
  const token = authHeader.split(' ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    return decodedToken;
  } catch (error) {
    throw new Error('Unauthorized: Invalid token');
  }
}

export async function POST(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { workshopId, mode, testEmail, customMessage } = await req.json();

    if (!workshopId) {
      return NextResponse.json({ error: 'workshopId is required' }, { status: 400 });
    }

    // 1. Fetch workshop info
    const workshopDoc = await adminDb.collection('workshops').doc(workshopId).get();
    if (!workshopDoc.exists) {
      return NextResponse.json({ error: 'Workshop not found' }, { status: 404 });
    }
    const workshop = workshopDoc.data() || {};

    // 2. Fetch registrations
    const registrationsSnapshot = await adminDb
      .collection('registrations')
      .where('workshopId', '==', workshopId)
      .get();

    if (registrationsSnapshot.empty) {
      return NextResponse.json({ success: true, count: 0, message: 'No registrations found' });
    }

    const participants: any[] = [];
    registrationsSnapshot.forEach((doc) => {
      participants.push({ id: doc.id, ...doc.data() });
    });

    // 3. Configure SMTP transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const emailSubject = `Important: How to Join "${workshop.title}"`;
    const fromEmail = process.env.EMAIL_FROM || 'K{devs} Coding Club <onboarding@resend.dev>';

    // Parse date safely
    let parsedDate = 'TBD';
    if (workshop.date) {
      const dt = typeof workshop.date.toDate === 'function' ? workshop.date.toDate() : new Date(workshop.date);
      if (!isNaN(dt.getTime())) {
        parsedDate = dt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
      }
    }

    const getHtmlContent = (userName: string, passcode: string, qrCode: string) => {
      const origin = req.nextUrl.origin;
      const checkInUrl = `${origin}/checkin/${qrCode}`;
      const messageBody = customMessage 
        ? customMessage.replace(/\n/g, '<br />')
        : `We are excited to welcome you to our upcoming workshop: <strong>${workshop.title}</strong>!`;

      return `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #21262d; border-radius: 12px; background-color: #0d1117; color: #ffffff;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #00f2fe; margin: 0; font-size: 24px; font-weight: bold; font-family: monospace;">K{devs} Coding Club</h2>
            <p style="color: #8b949e; font-size: 13px; margin: 5px 0 0 0;">School of Computer Application, KIIT</p>
          </div>
          
          <div style="border-top: 1px solid #21262d; padding-top: 20px;">
            <p style="font-size: 15px; line-height: 1.6; color: #c9d1d9;">Dear <strong>${userName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.6; color: #c9d1d9;">${messageBody}</p>
            
            <div style="background: rgba(0, 242, 254, 0.1); border-left: 4px solid #00f2fe; padding: 15px; margin: 20px 0; border-radius: 4px;">
              <h4 style="margin: 0 0 10px 0; color: #00f2fe; font-size: 15px;">🗓️ Event Details:</h4>
              <p style="margin: 0 0 5px 0; font-size: 14px; color: #c9d1d9;"><strong>Date &amp; Time:</strong> ${parsedDate}</p>
              <p style="margin: 0; font-size: 14px; color: #c9d1d9;"><strong>Venue:</strong> ${workshop.venue || 'Online Mode'}</p>
            </div>

            <h4 style="color: #58a6ff; font-size: 16px; margin: 25px 0 10px 0; border-bottom: 1px solid #21262d; padding-bottom: 5px;">🚀 Event Access Steps:</h4>
            <ol style="padding-left: 20px; font-size: 14px; line-height: 1.8; color: #c9d1d9; margin: 0 0 20px 0;">
              <li><strong>Scan your ticket QR code</strong> or click the <strong>"View Ticket &amp; Join Event"</strong> button below to open your dashboard.</li>
              <li>On your dashboard, a direct <strong>"Join Workshop"</strong> link will become active. Make sure to attend using your registered <strong>KIIT Mail ID</strong>.</li>
              <li>Once the workshop concludes, a live <strong>Quiz</strong> will start on the same dashboard.</li>
              <li>Complete the Quiz, and upon passing, your verified **instant certificate** will be generated and available for download immediately!</li>
            </ol>

            <div style="text-align: center; margin: 25px 0;">
              <a href="${checkInUrl}" style="background-color: #00f2fe; color: #000000; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 8px; font-size: 14px; display: inline-block;">🎟️ View Ticket &amp; Join Event</a>
            </div>

            <div style="background: #161b22; border: 1px solid #30363d; padding: 20px; border-radius: 8px; text-align: center; margin: 25px 0;">
              <p style="margin: 0 0 8px 0; font-size: 13px; color: #8b949e; text-transform: uppercase; tracking-wider: 1px;">Your Entry Passcode</p>
              <span style="font-size: 26px; color: #00f2fe; font-weight: bold; letter-spacing: 4px; background: #0d1117; padding: 6px 20px; border-radius: 6px; border: 1px solid #30363d;">${passcode}</span>
              <p style="margin: 15px 0 0 0; font-size: 12px; color: #8b949e;">Verification ID: <code style="color: #ff7b72; font-family: monospace;">${qrCode}</code></p>
            </div>

            <p style="font-size: 14px; line-height: 1.6; color: #c9d1d9;">If you face any issues, feel free to contact any K{devs} club member at the venue.</p>
            <p style="font-size: 14px; line-height: 1.6; color: #c9d1d9; margin-top: 25px;">Best regards,<br /><strong style="color: #00f2fe;">K{devs} Team</strong></p>
          </div>

          <div style="border-top: 1px solid #21262d; margin-top: 30px; padding-top: 15px; text-align: center;">
            <p style="font-size: 11px; color: #8b949e; margin: 0;">This email is sent to registered participants of K{devs} events.</p>
          </div>
        </div>
      `;
    };

    if (mode === 'dry-run') {
      if (testEmail) {
        const sample = participants[0];
        await transporter.sendMail({
          from: fromEmail,
          to: testEmail,
          subject: `[TEST] ${emailSubject}`,
          html: getHtmlContent(sample.name, sample.passcode, sample.id),
        });
        return NextResponse.json({ success: true, count: 1, message: `Test email sent to ${testEmail}` });
      }
      return NextResponse.json({ success: true, count: participants.length, message: 'Dry-run success' });
    }

    if (mode === 'send') {
      let sentCount = 0;
      for (const p of participants) {
        try {
          await transporter.sendMail({
            from: fromEmail,
            to: p.email,
            subject: emailSubject,
            html: getHtmlContent(p.name, p.passcode, p.id),
          });
          sentCount++;
        } catch (err) {
          console.error(`Failed to send to ${p.email}:`, err);
        }
        // Throttle slightly
        await new Promise((r) => setTimeout(r, 200));
      }
      return NextResponse.json({ success: true, count: sentCount });
    }

    return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}
