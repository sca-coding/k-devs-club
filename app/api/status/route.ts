import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Query workshop registrations
    const registrationsSnapshot = await adminDb
      .collection('registrations')
      .where('email', '==', cleanEmail)
      .get();

    const workshopResults: any[] = [];

    // Fetch workshop details for each registration
    for (const doc of registrationsSnapshot.docs) {
      const reg = doc.data();
      const workshopId = reg.workshopId;
      
      let workshopTitle = 'Unknown Event';
      let workshopStartAt = '';
      let workshopStatus = 'upcoming';

      if (workshopId) {
        const wsDoc = await adminDb.collection('workshops').doc(workshopId).get();
        if (wsDoc.exists) {
          const ws = wsDoc.data();
          workshopTitle = ws?.title || 'Unknown Event';
          workshopStartAt = ws?.startAt || '';
          workshopStatus = ws?.status || 'upcoming';
        }
      }

      workshopResults.push({
        type: 'workshop',
        id: reg.id,
        workshopId: reg.workshopId || workshopId,
        name: reg.name,
        email: reg.email,
        whatsapp: reg.whatsapp,
        dept: reg.dept,
        qrCode: reg.qrCode,
        checkedIn: reg.checkedIn,
        registeredAt: reg.registeredAt,
        workshopTitle,
        workshopStartAt,
        workshopStatus,
      });
    }

    // 2. Query recruitment cohort applications for this email
    const recruitmentsSnap = await adminDb
      .collection('recruitments')
      .where('kiitEmail', '==', cleanEmail)
      .get();

    const recruitmentResults: any[] = [];

    // Fetch current recruitment settings (Google Meet link and meeting schedule)
    const settingsDoc = await adminDb.collection('settings').doc('recruitment_cohort').get();
    const cohortSettings = settingsDoc.exists ? settingsDoc.data() : null;

    const meetLink = cohortSettings?.meetLink || 'https://meet.google.com/pwq-tnnk-hjc';
    const meetTime = cohortSettings?.meetTime || '2026-12-05T10:00:00+05:30';
    const showMeetButton = cohortSettings?.showMeetButton ?? false;

    recruitmentsSnap.forEach((doc) => {
      const r = doc.data();
      recruitmentResults.push({
        type: 'recruitment',
        id: doc.id,
        name: r.name,
        rollNo: r.rollNo,
        department: r.department,
        kiitEmail: r.kiitEmail,
        position: r.position,
        year: r.year || cohortSettings?.activeYear || '2027',
        status: r.status || 'pending',
        createdAt: r.createdAt,
        meetLink,
        meetTime,
        showMeetButton,
      });
    });

    // Check legacy recruitments_2026 if not found
    if (recruitmentResults.length === 0) {
      const legSnap = await adminDb
        .collection('recruitments_2026')
        .where('kiitEmail', '==', cleanEmail)
        .get();

      legSnap.forEach((doc) => {
        const r = doc.data();
        recruitmentResults.push({
          type: 'recruitment',
          id: doc.id,
          name: r.name,
          rollNo: r.rollNo,
          department: r.department,
          kiitEmail: r.kiitEmail,
          position: r.position,
          year: r.year || '2026',
          status: r.status || 'pending',
          createdAt: r.createdAt,
          meetLink,
          meetTime,
          showMeetButton,
        });
      });
    }

    return NextResponse.json({
      workshops: workshopResults,
      recruitments: recruitmentResults,
      settings: {
        meetLink,
        meetTime,
        showMeetButton,
      },
    });
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to search' }, { status: 500 });
  }
}
