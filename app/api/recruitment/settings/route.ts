import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

// Public GET endpoint for Home page & Modal: returns active recruitment settings
export async function GET() {
  try {
    const docRef = adminDb.collection('settings').doc('recruitment_cohort');
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      const defaultData = {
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
        meetLink: 'https://meet.google.com/pwq-tnnk-hjc',
        meetTime: '2026-12-05T10:00:00+05:30', // Saturday Dec 5
        showMeetButton: false, // controlled by admin or time
        updatedAt: new Date().toISOString(),
      };
      await docRef.set(defaultData);
      return NextResponse.json(defaultData);
    }

    const data = docSnap.data() || {};
    if (!data.meetLink) {
      data.meetLink = 'https://meet.google.com/pwq-tnnk-hjc';
    }
    if (!data.meetTime) {
      data.meetTime = '2026-12-05T10:00:00+05:30';
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error getting recruitment settings:', error);
    return NextResponse.json(
      {
        activeYear: '2027',
        title: 'KIIT Coding Club Recruitment 2027',
        deadline: '2026-12-04T23:59:59+05:30',
        isOpen: true,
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
      },
      { status: 200 }
    );
  }
}

// POST endpoint for public submission or fallback
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    await adminDb.collection('settings').doc('recruitment_cohort').set(body, { merge: true });
    return NextResponse.json({ success: true, ...body });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update settings' },
      { status: 500 }
    );
  }
}
