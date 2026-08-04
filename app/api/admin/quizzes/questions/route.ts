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
    const quizId = searchParams.get('quizId');

    if (!quizId) {
      return NextResponse.json({ error: 'Quiz ID is required' }, { status: 400 });
    }

    const snapshot = await adminDb
      .collection('quizzes')
      .doc(quizId)
      .collection('questions')
      .orderBy('orderNo', 'asc')
      .get();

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
    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get('quizId');

    if (!quizId) {
      return NextResponse.json({ error: 'Quiz ID is required' }, { status: 400 });
    }

    const body = await req.json();
    const { question, optionA, optionB, optionC, optionD, correctOption, orderNo } = body;

    if (!question || !optionA || !optionB || !optionC || !optionD || !correctOption) {
      return NextResponse.json({ error: 'Missing required question fields' }, { status: 400 });
    }

    const questionData = {
      question,
      optionA,
      optionB,
      optionC,
      optionD,
      correctOption,
      orderNo: Number(orderNo || 0),
    };

    const docRef = await adminDb
      .collection('quizzes')
      .doc(quizId)
      .collection('questions')
      .add(questionData);

    return NextResponse.json({ id: docRef.id, ...questionData });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get('quizId');
    const id = searchParams.get('id');

    if (!quizId || !id) {
      return NextResponse.json({ error: 'Quiz ID and Question ID are required' }, { status: 400 });
    }

    const body = await req.json();
    const { question, optionA, optionB, optionC, optionD, correctOption, orderNo } = body;

    const updateData: any = {};
    if (question !== undefined) updateData.question = question;
    if (optionA !== undefined) updateData.optionA = optionA;
    if (optionB !== undefined) updateData.optionB = optionB;
    if (optionC !== undefined) updateData.optionC = optionC;
    if (optionD !== undefined) updateData.optionD = optionD;
    if (correctOption !== undefined) updateData.correctOption = correctOption;
    if (orderNo !== undefined) updateData.orderNo = Number(orderNo);

    await adminDb
      .collection('quizzes')
      .doc(quizId)
      .collection('questions')
      .doc(id)
      .update(updateData);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await verifyAdmin(req);
    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get('quizId');
    const id = searchParams.get('id');

    if (!quizId || !id) {
      return NextResponse.json({ error: 'Quiz ID and Question ID are required' }, { status: 400 });
    }

    await adminDb
      .collection('quizzes')
      .doc(quizId)
      .collection('questions')
      .doc(id)
      .delete();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}
