import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snap = await adminDb.collection('contributors').orderBy('createdAt', 'desc').get();
    const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json({ items });
  } catch (err) {
    console.error('GET /api/contributors error:', err);
    return NextResponse.json({ error: 'Failed to load contributors' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...data } = body;
    if (id) {
      await adminDb.collection('contributors').doc(id).set(data, { merge: true });
      return NextResponse.json({ id, ...data });
    }
    const docRef = await adminDb.collection('contributors').add({
      ...data,
      createdAt: data.createdAt || new Date().toISOString(),
    });
    return NextResponse.json({ id: docRef.id, ...data });
  } catch (err) {
    console.error('POST /api/contributors error:', err);
    return NextResponse.json({ error: 'Failed to save contributor' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (Array.isArray(body.updates)) {
      const batch = adminDb.batch();
      for (const u of body.updates) {
        if (u.id) {
          batch.update(adminDb.collection('contributors').doc(u.id), { order: Number(u.order) || 0 });
        }
      }
      await batch.commit();
      return NextResponse.json({ ok: true });
    }
    const { id, ...data } = body;
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
    await adminDb.collection('contributors').doc(id).update(data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/contributors error:', err);
    return NextResponse.json({ error: 'Failed to update contributor' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
    await adminDb.collection('contributors').doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/contributors error:', err);
    return NextResponse.json({ error: 'Failed to delete contributor' }, { status: 500 });
  }
}
