import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

// Get registration details
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');

    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    const registrationsSnapshot = await adminDb
      .collectionGroup('registrations')
      .where('qrCode', '==', code)
      .get();

    if (registrationsSnapshot.empty) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const regDoc = registrationsSnapshot.docs[0];
    const regData = regDoc.data();
    const workshopId = regData.workshopId;

    const wsDoc = await adminDb.collection('workshops').doc(workshopId).get();
    if (!wsDoc.exists) {
      return NextResponse.json({ error: 'Workshop not found' }, { status: 404 });
    }
    const wsData = wsDoc.data()!;

    const result = {
      id: regDoc.id,
      name: regData.name,
      email: regData.email,
      whatsapp: regData.whatsapp,
      dept: regData.dept,
      checkedIn: regData.checkedIn || false,
      registeredAt: regData.registeredAt,
      workshopId: workshopId,
      workshopTitle: wsData.title,
      workshopStartAt: wsData.startAt,
      workshopStatus: wsData.status,
      meetLink: wsData.meetLink || '',
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Fetch failed' }, { status: 500 });
  }
}

// Perform check-in / join
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code } = body;

    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    const registrationsSnapshot = await adminDb
      .collectionGroup('registrations')
      .where('qrCode', '==', code)
      .get();

    if (registrationsSnapshot.empty) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const regDoc = registrationsSnapshot.docs[0];
    await regDoc.ref.update({ checkedIn: true });

    return NextResponse.json({ success: true, message: 'Successfully checked in' });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Check-in failed' }, { status: 500 });
  }
}
