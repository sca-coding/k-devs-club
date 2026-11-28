import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase-admin';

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
        positions,
        departments,
        whatsappGroupUrl,
      } = body;

      const payload = {
        activeYear: activeYear || '2027',
        title: title || `KIIT Coding Club Recruitment ${activeYear || '2027'}`,
        deadline: deadline || '2026-12-04T23:59:59+05:30',
        isOpen: isOpen ?? true,
        closedNotice: closedNotice || '',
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
    const docSnap = await docRef.get();

    if (docSnap.exists) {
      await docRef.update({ status, ...(remarks ? { remarks } : {}) });
    } else {
      // Legacy collection check
      const legRef = adminDb.collection('recruitments_2026').doc(id);
      await legRef.update({ status, ...(remarks ? { remarks } : {}) });
    }

    return NextResponse.json({ success: true, id, status });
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
