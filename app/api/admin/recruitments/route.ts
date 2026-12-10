import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase-admin';
import nodemailer from 'nodemailer';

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

const SELECTED_WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/HWqvFi1Uh25H0AjBs8Kwyx?mode=gi_t';
const APP_STATUS_URL = 'https://k-devs.vercel.app/status'; // fallback status url

// Helper: Send status change email (Shortlisted or Selected)
async function sendStatusNotificationEmail({
  to,
  name,
  position,
  status,
  meetTime,
}: {
  to: string;
  name: string;
  position: string;
  status: 'shortlisted' | 'selected';
  meetTime?: string;
}) {
  const transporter = getTransporter();
  const fromEmail = process.env.EMAIL_FROM || 'K-{devs} <coding.fca@kiit.ac.in>';
  const isSelected = status === 'selected';

  const subject = isSelected
    ? `🎉 Congratulations! Selected for ${position} - KIIT Coding Club Recruitment 2027`
    : `✨ Shortlisted: Check Your Interview Status - KIIT Coding Club Recruitment 2027`;

  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 620px; margin: 0 auto; padding: 25px; border: 1px solid #1e293b; border-radius: 12px; background-color: #0b0f19; color: #f8fafc;">
      <div style="text-align: center; margin-bottom: 25px;">
        <h1 style="color: #00f2fe; margin: 0 0 8px 0; font-size: 26px; letter-spacing: 1px;">K{devs} Coding Club</h1>
        <p style="color: #94a3b8; margin: 0; font-size: 14px;">School of Computer Applications, KIIT</p>
      </div>

      <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 22px; margin-bottom: 25px;">
        <h2 style="color: #ffffff; font-size: 19px; margin-top: 0;">Dear ${name},</h2>
        
        ${
          isSelected
            ? `
              <p style="color: #cbd5e1; line-height: 1.6; font-size: 15px;">
                We are thrilled to officially inform you that you have been <strong>SELECTED</strong> for the core position of <strong style="color: #00f2fe;">${position}</strong> in the <strong>KIIT Coding Club (Cohort 2027)</strong>!
              </p>
              
              <div style="margin: 20px 0; padding: 15px; background: rgba(168, 85, 247, 0.1); border-left: 3px solid #a855f7; border-radius: 4px;">
                <p style="margin: 0; font-size: 15px; color: #e2e8f0;">
                  🎉 <strong>Position Confirmed:</strong> ${position}<br />
                  Your position has been locked. Welcome to the core leadership team!
                </p>
              </div>

              <!-- Official Core Team WhatsApp Group for Selected Members -->
              <div style="text-align: center; background: linear-gradient(135deg, rgba(37, 211, 102, 0.15), rgba(0, 242, 254, 0.1)); border: 1px solid rgba(37, 211, 102, 0.4); border-radius: 8px; padding: 20px; margin: 25px 0;">
                <h3 style="color: #25d366; font-size: 16px; margin: 0 0 8px 0;">Join Official Core Team WhatsApp Group</h3>
                <p style="color: #cbd5e1; font-size: 13px; margin: 0 0 16px 0;">
                  Please join our official WhatsApp group for selected members to receive onboarding briefings, access credentials, and next steps:
                </p>
                <a href="${SELECTED_WHATSAPP_GROUP_URL}" style="display: inline-block; background-color: #25d366; color: #000000; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 6px; font-size: 14px; box-shadow: 0 4px 15px rgba(37, 211, 102, 0.3);">
                  👉 Join Core Team WhatsApp Group
                </a>
                <p style="color: #64748b; font-size: 11px; margin: 10px 0 0 0; word-break: break-all;">
                  ${SELECTED_WHATSAPP_GROUP_URL}
                </p>
              </div>
            `
            : `
              <p style="color: #cbd5e1; line-height: 1.6; font-size: 15px;">
                Congratulations! We have reviewed your application and you have been <strong>SHORTLISTED</strong> for the position of <strong style="color: #00f2fe;">${position}</strong> in the <strong>KIIT Coding Club Recruitment 2027</strong>.
              </p>

              <div style="margin: 20px 0; padding: 15px; background: rgba(34, 197, 94, 0.1); border-left: 3px solid #22c55e; border-radius: 4px;">
                <p style="margin: 0; font-size: 15px; color: #e2e8f0;">
                  ⚡ <strong>Status:</strong> Shortlisted for Interaction Round
                </p>
              </div>

              <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                The interactive interaction / interview session is scheduled for <strong>${
                  meetTime
                    ? new Date(meetTime).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })
                    : 'the scheduled date & time'
                }</strong>. 
                The live Google Meet access button will unlock directly on our portal under <strong>My Status</strong> after the timer ends.
              </p>

              <!-- Link to My Status Page -->
              <div style="text-align: center; margin: 25px 0;">
                <a href="${APP_STATUS_URL}" style="display: inline-block; background-color: #00f2fe; color: #000000; font-weight: bold; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 15px; box-shadow: 0 4px 15px rgba(0, 242, 254, 0.3);">
                  🔍 Check Status &amp; Unlock Meeting
                </a>
                <p style="color: #94a3b8; font-size: 12px; margin-top: 10px;">
                  Open the portal, enter your KIIT Email ID (<strong style="color: #ffffff;">${to}</strong>) to see the countdown timer and access the live meeting button.
                </p>
              </div>
            `
        }

        <p style="color: #94a3b8; font-size: 12px; margin-top: 15px;">
          * Please ensure you join all official sessions using your official KIIT Email account.
        </p>
      </div>

      <div style="border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 18px; margin-top: 20px;">
        <p style="color: #00f2fe; font-size: 14px; font-weight: 600; margin: 0 0 2px 0;">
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
        to,
        subject,
        html: htmlContent,
      });
      return { success: true };
    } catch (err) {
      console.error(`Failed to send ${status} email to ${to}:`, err);
      return { success: false, error: err };
    }
  }
  return { success: false, error: 'SMTP not configured' };
}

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

// GET: Fetch applications (filtered optionally by year/batch) and recruitment cohort settings
export async function GET(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const batchYear = searchParams.get('year') || 'all';

    // 1. Fetch cohort settings
    const settingsDoc = await adminDb.collection('settings').doc('recruitment_cohort').get();
    let cohortSettings = {
      activeYear: '2027',
      title: 'KIIT Coding Club Recruitment 2027',
      deadline: '2026-12-04T23:59:59+05:30',
      isOpen: true,
      closedNotice:
        'If anyone still wishes to register at this moment, please fill out the form available in the Contact & Support section. After submitting the form, you will be redirected to send your details via WhatsApp or Email.\n\nWe sincerely thank everyone who has already completed their registration. Your support means a lot to us. A confirmation email with further details will be sent to you soon, so please keep checking your email regularly.\n\nThank you.',
      positions: [
        'President',
        'Vice President',
        'Coordinator',
        'Secretary',
        'Social Media Handler',
        'Web Developer',
      ],
      departments: ['MCA', 'BCA', 'M.Sc', 'B.sc'],
      whatsappGroupUrl: 'https://chat.whatsapp.com/Bnvd4ifr75eBoK4mDyGL4O?mode=gi_t',
    };

    if (settingsDoc.exists) {
      cohortSettings = { ...cohortSettings, ...settingsDoc.data() };
    } else {
      await adminDb.collection('settings').doc('recruitment_cohort').set(cohortSettings);
    }

    // 2. Fetch applications from collection `recruitments`
    let queryRef: FirebaseFirestore.Query = adminDb.collection('recruitments');
    if (batchYear !== 'all') {
      queryRef = queryRef.where('year', '==', batchYear);
    }

    const snapshot = await queryRef.get();
    const applications: any[] = [];
    snapshot.forEach((d) => {
      applications.push({ id: d.id, ...d.data() });
    });

    // Also check legacy `recruitments_2026` if empty
    if (applications.length === 0) {
      const legSnap = await adminDb.collection('recruitments_2026').get();
      legSnap.forEach((d) => {
        applications.push({ id: d.id, year: '2026', ...d.data() });
      });
    }

    applications.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    return NextResponse.json({
      success: true,
      settings: cohortSettings,
      applications,
    });
  } catch (error: any) {
    console.error('Admin recruitments GET error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: error.message.includes('Unauthorized') ? 401 : 500 }
    );
  }
}

// POST: Save/Update recruitment settings (or create a new cohort/year)
export async function POST(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const body = await req.json();
    const { action } = body;

    // Action: Update Settings or Create New Cohort
    if (action === 'save_settings' || action === 'create_cohort') {
      const {
        activeYear,
        title,
        deadline,
        isOpen,
        closedNotice,
        recruitmentSubtitle,
        positions,
        departments,
        whatsappGroupUrl,
        meetLink,
        meetTime,
        showMeetButton,
      } = body;

      const payload = {
        activeYear: activeYear || '2027',
        title: title || `KIIT Coding Club Recruitment ${activeYear || '2027'}`,
        deadline: deadline || '2026-12-04T23:59:59+05:30',
        isOpen: isOpen ?? true,
        closedNotice: closedNotice || '',
        recruitmentSubtitle:
          recruitmentSubtitle ||
          'Decode Your Potential! Apply for: President, VP, Coordinator, Secretary, Social Media & Web Developer.',
        positions: positions || [
          'President',
          'Vice President',
          'Coordinator',
          'Secretary',
          'Social Media Handler',
          'Web Developer',
        ],
        departments: departments || ['MCA', 'BCA', 'M.Sc', 'B.sc'],
        whatsappGroupUrl: whatsappGroupUrl || 'https://chat.whatsapp.com/Bnvd4ifr75eBoK4mDyGL4O?mode=gi_t',
        meetLink: meetLink || 'https://meet.google.com/pwq-tnnk-hjc',
        meetTime: meetTime || '2026-12-05T10:00:00+05:30',
        showMeetButton: showMeetButton ?? false,
        updatedAt: new Date().toISOString(),
      };

      await adminDb.collection('settings').doc('recruitment_cohort').set(payload, { merge: true });
      return NextResponse.json({ success: true, settings: payload });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Admin recruitments POST error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: error.message.includes('Unauthorized') ? 401 : 500 }
    );
  }
}

// PATCH: Update application status (shortlisted, selected, rejected, pending)
export async function PATCH(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { id, status, remarks } = await req.json();

    if (!id || !status) {
      return NextResponse.json({ error: 'ID and Status are required' }, { status: 400 });
    }

    const docRef = adminDb.collection('recruitments').doc(id);
    let docSnap = await docRef.get();
    let isLegacy = false;

    if (!docSnap.exists) {
      // Legacy collection check
      const legRef = adminDb.collection('recruitments_2026').doc(id);
      docSnap = await legRef.get();
      isLegacy = true;
    }

    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const appData = docSnap.data() || {};
    const targetRef = isLegacy
      ? adminDb.collection('recruitments_2026').doc(id)
      : adminDb.collection('recruitments').doc(id);

    await targetRef.update({
      status,
      updatedAt: new Date().toISOString(),
      ...(remarks ? { remarks } : {}),
    });

    // Automatically send Confirmation Email if Shortlisted or Selected!
    let emailSent = false;
    let emailError: string | null = null;

    if (status === 'shortlisted' || status === 'selected') {
      const recipientEmail = appData.kiitEmail || appData.personalEmail || appData.email;
      if (recipientEmail) {
        const settingsSnap = await adminDb.collection('settings').doc('recruitment_cohort').get();
        const currentMeetTime = settingsSnap.exists ? settingsSnap.data()?.meetTime : undefined;
        const mailRes = await sendStatusNotificationEmail({
          to: recipientEmail,
          name: appData.name || 'Candidate',
          position: appData.position || 'Core Member',
          status,
          meetTime: currentMeetTime,
        });
        emailSent = mailRes.success;
        if (!mailRes.success) {
          emailError = (mailRes.error as any)?.message || String(mailRes.error || 'SMTP Error');
        }
      }
    }

    return NextResponse.json({ success: true, id, status, emailSent, emailError });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: error.message.includes('Unauthorized') ? 401 : 500 }
    );
  }
}

// DELETE: Delete an application
export async function DELETE(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await adminDb.collection('recruitments').doc(id).delete();
    await adminDb.collection('recruitments_2026').doc(id).delete();

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: error.message.includes('Unauthorized') ? 401 : 500 }
    );
  }
}
