import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snap = await adminDb.collection('hero_slides').orderBy('order', 'asc').get();
    const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json({ items });
  } catch (err) {
    console.error('GET /api/hero-slides error:', err);
    return NextResponse.json({ error: 'Failed to load hero slides' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageUrl, device, order } = body;
    if (!imageUrl || !device) {
      return NextResponse.json({ error: 'imageUrl and device are required' }, { status: 400 });
    }
    const newSlide = {
      imageUrl: String(imageUrl),
      device: device === 'mobile' ? 'mobile' : 'desktop',
      order: Number(order) || 0,
      createdAt: new Date().toISOString(),
    };
    const docRef = await adminDb.collection('hero_slides').add(newSlide);
    return NextResponse.json({ id: docRef.id, ...newSlide });
  } catch (err) {
    console.error('POST /api/hero-slides error:', err);
    return NextResponse.json({ error: 'Failed to save hero slide' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (Array.isArray(body.updates)) {
      const batch = adminDb.batch();
      for (const u of body.updates) {
        if (u.id) {
          batch.update(adminDb.collection('hero_slides').doc(u.id), { order: Number(u.order) || 0 });
        }
      }
      await batch.commit();
      return NextResponse.json({ ok: true });
    }
    const { id, imageUrl, order, objectPosition } = body;
    if (!id) {
      return NextResponse.json({ error: 'id or updates array required' }, { status: 400 });
    }
    const updateData: Record<string, unknown> = {};
    if (imageUrl !== undefined) updateData.imageUrl = String(imageUrl);
    if (order !== undefined) updateData.order = Number(order) || 0;
    if (objectPosition !== undefined) updateData.objectPosition = String(objectPosition);
    await adminDb.collection('hero_slides').doc(id).update(updateData);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/hero-slides error:', err);
    return NextResponse.json({ error: 'Failed to reorder hero slides' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }
    await adminDb.collection('hero_slides').doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/hero-slides error:', err);
    return NextResponse.json({ error: 'Failed to delete hero slide' }, { status: 500 });
  }
}
