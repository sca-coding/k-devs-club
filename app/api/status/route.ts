import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Query registrations collection group
    const registrationsSnapshot = await adminDb
      .collectionGroup('registrations')
      .where('email', '==', email.toLowerCase())
      .get();

    const results: any[] = [];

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

      results.push({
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

    return NextResponse.json(results);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to search' }, { status: 500 });
  }
}
