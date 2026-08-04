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
    const id = searchParams.get('id');

    if (id) {
      const doc = await adminDb.collection('quizzes').doc(id).get();
      if (!doc.exists) {
        return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
      }
      return NextResponse.json({ id: doc.id, ...doc.data() });
    }

    const snapshot = await adminDb.collection('quizzes').orderBy('createdAt', 'desc').get();
    const list: any[] = [];
    snapshot.forEach((doc) => {
      list.push({ id: doc.id, ...doc.data() });
    });
    return NextResponse.json(list);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const body = await req.json();
    const { workshopId, title, description, instructions, status, startDate, endDate, duration, passPercentage, enableCertificate } = body;

    if (!workshopId || !title || !startDate || !endDate || !duration) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const quizData = {
      workshopId,
      title,
      description: description || '',
      instructions: instructions || '',
      status: status || 'draft',
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      duration: Number(duration),
      passPercentage: Number(passPercentage || 0),
      enableCertificate: Boolean(enableCertificate),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const docRef = await adminDb.collection('quizzes').add(quizData);
    return NextResponse.json({ id: docRef.id, ...quizData });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Quiz ID is required' }, { status: 400 });
    }

    const body = await req.json();
    const { workshopId, title, description, instructions, status, startDate, endDate, duration, passPercentage, enableCertificate } = body;

    // Check if quiz has attempts before letting them modify questions/settings easily, or just update
    const attemptCheck = await adminDb.collection('quiz_attempts').where('quizId', '==', id).limit(1).get();
    if (!attemptCheck.empty && status === 'draft') {
      // If there are already attempts, we shouldn't unpublish without warning, but we let it update
    }

    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (workshopId !== undefined) updateData.workshopId = workshopId;
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (instructions !== undefined) updateData.instructions = instructions;
    if (status !== undefined) updateData.status = status;
    if (startDate !== undefined) updateData.startDate = new Date(startDate).toISOString();
    if (endDate !== undefined) updateData.endDate = new Date(endDate).toISOString();
    if (duration !== undefined) updateData.duration = Number(duration);
    if (passPercentage !== undefined) updateData.passPercentage = Number(passPercentage);
    if (enableCertificate !== undefined) updateData.enableCertificate = Boolean(enableCertificate);

    await adminDb.collection('quizzes').doc(id).update(updateData);
    return NextResponse.json({ success: true });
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
      return NextResponse.json({ error: 'Quiz ID is required' }, { status: 400 });
    }

    // Delete subcollection questions
    const questionsSnapshot = await adminDb.collection('quizzes').doc(id).collection('questions').get();
    const batch = adminDb.batch();
    questionsSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });
    batch.delete(adminDb.collection('quizzes').doc(id));
    await batch.commit();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}
