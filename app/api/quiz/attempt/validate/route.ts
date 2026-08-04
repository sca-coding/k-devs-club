import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get('quizId');
    const questionId = searchParams.get('questionId');

    if (!quizId || !questionId) {
      return NextResponse.json({ error: 'Quiz ID and Question ID are required' }, { status: 400 });
    }

    const doc = await adminDb
      .collection('quizzes')
      .doc(quizId)
      .collection('questions')
      .doc(questionId)
      .get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    const correctOption = doc.data()!.correctOption;
    return NextResponse.json({ correctOption });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
