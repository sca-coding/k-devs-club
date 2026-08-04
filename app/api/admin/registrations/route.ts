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

export async function GET(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const workshopId = searchParams.get('workshopId');

    if (!workshopId) {
      return NextResponse.json({ error: 'WorkshopId is required' }, { status: 400 });
    }

    const registrationsSnapshot = await adminDb
      .collection('registrations')
      .where('workshopId', '==', workshopId)
      .get();

    const results: any[] = [];
    registrationsSnapshot.forEach((doc) => {
      results.push({ id: doc.id, ...doc.data() });
    });

    // Sort registrations by registeredAt locally
    results.sort((a, b) => new Date(b.registeredAt || 0).getTime() - new Date(a.registeredAt || 0).getTime());

    return NextResponse.json(results);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const workshopId = searchParams.get('workshopId');

    if (id) {
      const { checkedIn } = await req.json();
      await adminDb.collection('registrations').doc(id).update({ checkedIn });
      return NextResponse.json({ success: true });
    } else if (workshopId) {
      const { checkedIn } = await req.json();
      const batch = adminDb.batch();
      const registrationsSnapshot = await adminDb
        .collection('registrations')
        .where('workshopId', '==', workshopId)
        .get();

      registrationsSnapshot.forEach((doc) => {
        batch.update(doc.ref, { checkedIn });
      });
      await batch.commit();
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'ID or WorkshopId is required' }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await adminDb.collection('registrations').doc(id).delete();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}
