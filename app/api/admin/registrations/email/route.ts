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
    const { workshopId, mode, testEmail, emailTemplate } = await req.json();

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
      
      let parsedBody = emailTemplate || '';
      if (!parsedBody) {
        parsedBody = `Dear {{name}},\n\nWe are excited to welcome you to our upcoming workshop: {{workshopTitle}}!\n\n🗓️ Event Details:\n• Date & Time: {{date}}\n• Venue: {{venue}}\n\n🚀 Event Access Steps:\n1. Click the "View Ticket & Join Event" button below to open your dashboard.\n2. On your dashboard, a direct "Join Workshop" link will become active. Make sure to attend using your registered KIIT Mail ID.\n3. Once the workshop concludes, a live Quiz will start on the same dashboard.\n4. Complete the Quiz, and upon passing, your verified instant certificate will be generated and available for download immediately!\n\nYour Entry Passcode: {{passcode}}\nVerification ID: {{verificationId}}`;
      }

      parsedBody = parsedBody
        .replace(/{{name}}/g, userName)
        .replace(/{{workshopTitle}}/g, workshop.title || '')
        .replace(/{{date}}/g, parsedDate)
        .replace(/{{venue}}/g, workshop.venue || 'Online Mode')
        .replace(/{{passcode}}/g, passcode)
        .replace(/{{verificationId}}/g, qrCode)
        .replace(/{{checkInUrl}}/g, checkInUrl);

      const formattedBody = parsedBody.replace(/\n/g, '<br />');

      return `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #21262d; border-radius: 12px; background-color: #0d1117; color: #ffffff;">
          <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #00f2fe; margin: 0; font-size: 24px; font-weight: bold; font-family: monospace;">K{devs} Coding Club</h2>
            <p style="color: #8b949e; font-size: 13px; margin: 5px 0 0 0;">School of Computer Application, KIIT</p>
          </div>
          
          <div style="border-top: 1px solid #21262d; padding-top: 20px; line-height: 1.6; color: #c9d1d9; font-size: 14px;">
            ${formattedBody}

            <div style="text-align: center; margin: 25px 0;">
              <a href="${checkInUrl}" style="background-color: #00f2fe; color: #000000; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 8px; font-size: 14px; display: inline-block;">🎟️ View Ticket &amp; Join Event</a>
            </div>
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
