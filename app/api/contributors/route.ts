import { NextResponse } from 'next/server';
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
