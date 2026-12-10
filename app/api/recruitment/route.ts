import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import nodemailer from 'nodemailer';

const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/Bnvd4ifr75eBoK4mDyGL4O?mode=gi_t';

const getTransporter = () => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER || 'coding.fca@kiit.ac.in';
  const pass = (process.env.SMTP_PASS || 'bkhk fbom doon rwpy').replace(/\s+/g, '');

  if (user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user, pass },
      tls: { rejectUnauthorized: false },
    });
  }
  return null;
};

async function sendRecruitmentConfirmationEmail({
  to,
  name,
  position,
  department,
  rollNo,
}: {
  to: string;
  name: string;
  position: string;
  department: string;
  rollNo: string;
}) {
  const fromEmail = process.env.EMAIL_FROM || 'K-{devs} <coding.fca@kiit.ac.in>';
  const transporter = getTransporter();

  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; padding: 25px; border: 1px solid #1e293b; border-radius: 12px; background-color: #0b0f19; color: #f8fafc;">
      <div style="text-align: center; margin-bottom: 25px;">
        <h1 style="color: #00f2fe; margin: 0 0 8px 0; font-size: 26px; letter-spacing: 1px;">K{devs} Coding Club</h1>
        <p style="color: #94a3b8; margin: 0; font-size: 14px;">Recruitment Cohort 2027 • School of Computer Applications, KIIT</p>
      </div>

      <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 20px; margin-bottom: 25px;">
        <h2 style="color: #ffffff; font-size: 18px; margin-top: 0;">Dear ${name},</h2>
        <p style="color: #cbd5e1; line-height: 1.6; font-size: 15px;">
          Thank you for applying to the <strong>KIIT Coding Club Recruitment 2027</strong> for the position of <strong style="color: #00f2fe;">${position}</strong>. We have received your response and our team is excited to check out your profile!
        </p>

        <div style="margin: 20px 0; padding: 15px; background: rgba(0, 242, 254, 0.05); border-left: 3px solid #00f2fe; border-radius: 4px;">
          <h3 style="color: #00f2fe; font-size: 15px; margin: 0 0 10px 0;">Application Summary:</h3>
          <p style="margin: 4px 0; font-size: 14px; color: #e2e8f0;"><strong>Roll No:</strong> ${rollNo}</p>
          <p style="margin: 4px 0; font-size: 14px; color: #e2e8f0;"><strong>Department:</strong> ${department}</p>
          <p style="margin: 4px 0; font-size: 14px; color: #e2e8f0;"><strong>Applied Position:</strong> ${position}</p>
        </div>

        <h3 style="color: #ffffff; font-size: 16px; margin-top: 20px; margin-bottom: 10px;">What's Next?</h3>
        <ul style="color: #94a3b8; font-size: 14px; line-height: 1.8; padding-left: 20px; margin: 0;">
          <li>Our tech leads will review your Resume and GitHub / Portfolio.</li>
          <li>Shortlisted candidates will receive an email for the next round (Interview / Task).</li>
          <li>Keep an eye on your official KIIT Email ID for updates.</li>
        </ul>
      </div>

      <!-- WhatsApp Group Invite Section -->
      <div style="text-align: center; background: linear-gradient(135deg, rgba(37, 211, 102, 0.1), rgba(0, 242, 254, 0.1)); border: 1px solid rgba(37, 211, 102, 0.3); border-radius: 8px; padding: 22px; margin-bottom: 25px;">
        <h3 style="color: #25d366; font-size: 17px; margin: 0 0 8px 0;">Official Recruitment WhatsApp Group</h3>
        <p style="color: #cbd5e1; font-size: 14px; margin: 0 0 16px 0;">
          Please join our WhatsApp group for real-time announcements, interview schedules, and discussion.
        </p>
        <a href="${WHATSAPP_GROUP_URL}" style="display: inline-block; background-color: #25d366; color: #000000; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 15px;">
          👉 Click to Join WhatsApp Group
        </a>
        <p style="color: #64748b; font-size: 12px; margin: 12px 0 0 0; word-break: break-all;">
          ${WHATSAPP_GROUP_URL}
        </p>
      </div>

      <div style="border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 20px; margin-top: 20px;">
        <p style="color: #e2e8f0; font-size: 14px; margin: 0 0 5px 0;">
          In the meantime, keep coding and stay curious!
        </p>
        <p style="color: #00f2fe; font-size: 15px; font-weight: 600; margin: 15px 0 2px 0;">
          Warm Regards,
        </p>
        <p style="color: #ffffff; font-size: 15px; font-weight: bold; margin: 0 0 2px 0;">
          Sumit Kumar
        </p>
        <p style="color: #94a3b8; font-size: 13px; margin: 0;">
          President, K{devs} Coding Club<br />
          School of Computer Applications, KIIT
        </p>
      </div>
    </div>
  `;

  if (transporter) {
    try {
      await transporter.sendMail({
        from: fromEmail,
        to: to,
        subject: `Application Received: KIIT Coding Club Recruitment 2027 - ${position}`,
        html: htmlContent,
      });
      return { success: true };
    } catch (error) {
      console.error('Error sending recruitment email via SMTP:', error);
      return { success: false, error };
    }
  }

  console.warn('SMTP transporter not configured.');
  return { success: false, error: 'SMTP not configured' };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      rollNo,
      department,
      kiitEmail,
      phone,
      whatsapp,
      personalEmail,
      portfolio,
      linkedin,
      github,
      resume,
      position,
      whyJoin,
    } = body;

    // Check deadline and active cohort from settings
    const settingsDoc = await adminDb.collection('settings').doc('recruitment_cohort').get();
    let isRegistrationOpen = true;
    let deadlineStr = '2026-12-04T23:59:59+05:30';
    let currentYear = '2027';

    if (settingsDoc.exists) {
      const sData = settingsDoc.data();
      if (sData) {
        if (sData.isOpen === false) isRegistrationOpen = false;
        if (sData.deadline) deadlineStr = sData.deadline;
        if (sData.activeYear) currentYear = sData.activeYear;
      }
    }

    if (!isRegistrationOpen || new Date() > new Date(deadlineStr)) {
      return NextResponse.json(
        { error: 'Recruitment registration is closed. The deadline has passed.' },
        { status: 403 }
      );
    }

    // Validation
    if (!name || !rollNo || !department || !kiitEmail || !phone || !whatsapp || !linkedin || !position || !whyJoin) {
      return NextResponse.json({ error: 'Please fill in all required fields' }, { status: 400 });
    }

    const trimmedKiitEmail = kiitEmail.trim().toLowerCase();
    if (!trimmedKiitEmail.endsWith('@kiit.ac.in')) {
      return NextResponse.json({ error: 'Must use your official KIIT email (@kiit.ac.in)' }, { status: 400 });
    }

    // Check duplicate application for the current year cohort
    const existing = await adminDb
      .collection('recruitments')
      .where('kiitEmail', '==', trimmedKiitEmail)
      .where('year', '==', currentYear)
      .limit(1)
      .get();

    if (!existing.empty) {
      return NextResponse.json(
        { error: `An application with this KIIT Email ID has already been submitted for Recruitment ${currentYear}.` },
        { status: 409 }
      );
    }

    const applicationData = {
      year: currentYear,
      name: name.trim(),
      rollNo: rollNo.trim(),
      department: department.trim(),
      kiitEmail: trimmedKiitEmail,
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      personalEmail: (personalEmail || '').trim().toLowerCase(),
      portfolio: (portfolio || '').trim(),
      linkedin: linkedin.trim(),
      github: (github || '').trim(),
      resume: (resume || '').trim(),
      position: position.trim(),
      whyJoin: whyJoin.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // Store in recruitments and legacy collection
    const docRef = await adminDb.collection('recruitments').add(applicationData);
    await adminDb.collection('recruitments_2026').doc(docRef.id).set(applicationData);

    // Send confirmation email synchronously right now so it is delivered immediately on form submit!
    let emailSent = false;
    let emailError: string | null = null;

    try {
      const emailResult = await sendRecruitmentConfirmationEmail({
        to: trimmedKiitEmail,
        name: applicationData.name,
        position: applicationData.position,
        department: applicationData.department,
        rollNo: applicationData.rollNo,
      });

      emailSent = emailResult.success;
      if (!emailResult.success) {
        emailError = String(emailResult.error || 'Failed to dispatch email');
        console.warn('Confirmation email dispatch note:', emailError);
      }

      // Also send copy to personal email if provided
      if (applicationData.personalEmail && applicationData.personalEmail !== trimmedKiitEmail) {
        await sendRecruitmentConfirmationEmail({
          to: applicationData.personalEmail,
          name: applicationData.name,
          position: applicationData.position,
          department: applicationData.department,
          rollNo: applicationData.rollNo,
        }).catch((e) => console.error('Personal email copy error:', e));
      }
    } catch (e: any) {
      console.error('Email sending failed in submission handler:', e);
      emailError = e.message;
    }

    return NextResponse.json({
      success: true,
      id: docRef.id,
      whatsappLink: WHATSAPP_GROUP_URL,
      emailSent,
      emailError,
    });
  } catch (error) {
    console.error('Recruitment submission error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
