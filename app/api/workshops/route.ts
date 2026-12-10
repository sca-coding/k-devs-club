import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snap = await adminDb.collection('workshops').orderBy('createdAt', 'desc').get();
    const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json({ items });
  } catch (err) {
    console.error('GET /api/workshops error:', err);
    return NextResponse.json({ error: 'Failed to load workshops' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...data } = body;
    if (id) {
      await adminDb.collection('workshops').doc(id).set(data, { merge: true });
      return NextResponse.json({ id, ...data });
    }
    const docRef = await adminDb.collection('workshops').add({
      ...data,
      createdAt: data.createdAt || new Date().toISOString(),
    });
    return NextResponse.json({ id: docRef.id, ...data });
  } catch (err) {
    console.error('POST /api/workshops error:', err);
    return NextResponse.json({ error: 'Failed to save workshop' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...data } = body;
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
    await adminDb.collection('workshops').doc(id).update(data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/workshops error:', err);
    return NextResponse.json({ error: 'Failed to update workshop' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
    await adminDb.collection('workshops').doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/workshops error:', err);
    return NextResponse.json({ error: 'Failed to delete workshop' }, { status: 500 });
  }
}
