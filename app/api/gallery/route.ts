import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const limitParam = req.nextUrl.searchParams.get('limit');
    const snap = await adminDb.collection('gallery').orderBy('order', 'asc').get();
    const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const limited = limitParam ? items.slice(0, Number(limitParam)) : items;
    return NextResponse.json({ items: limited });
  } catch (err) {
    console.error('GET /api/gallery error:', err);
    return NextResponse.json({ error: 'Failed to load gallery' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, category, imageUrl, order } = body;
    if (!imageUrl || !category) {
      return NextResponse.json({ error: 'imageUrl and category are required' }, { status: 400 });
    }
    const newItem = {
      title: (title || `${category} Photo`).trim(),
      category: String(category).trim(),
      imageUrl: String(imageUrl),
      order: Number(order) || 0,
      createdAt: new Date().toISOString(),
    };
    const docRef = await adminDb.collection('gallery').add(newItem);
    return NextResponse.json({ id: docRef.id, ...newItem });
  } catch (err) {
    console.error('POST /api/gallery error:', err);
    return NextResponse.json({ error: 'Failed to save gallery item' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (Array.isArray(body.updates)) {
      const batch = adminDb.batch();
      for (const u of body.updates) {
        if (u.id) {
          batch.update(adminDb.collection('gallery').doc(u.id), { order: Number(u.order) || 0 });
        }
      }
      await batch.commit();
      return NextResponse.json({ ok: true });
    }

    const { id, title, category, order, imageUrl } = body;
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }
    const updateData: Record<string, unknown> = {};
    if (title !== undefined) updateData.title = String(title).trim() || 'Untitled';
    if (category !== undefined) updateData.category = String(category).trim();
    if (order !== undefined) updateData.order = Number(order) || 0;
    if (imageUrl !== undefined) updateData.imageUrl = String(imageUrl);

    await adminDb.collection('gallery').doc(id).update(updateData);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/gallery error:', err);
    return NextResponse.json({ error: 'Failed to update gallery item' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }
    await adminDb.collection('gallery').doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/gallery error:', err);
    return NextResponse.json({ error: 'Failed to delete gallery item' }, { status: 500 });
  }
}
