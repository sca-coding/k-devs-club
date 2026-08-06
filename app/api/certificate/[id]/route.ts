import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    if (!id) {
      return NextResponse.json({ error: 'Certificate ID is required' }, { status: 400 });
    }

    // Fetch the quiz attempt
    const attemptDoc = await adminDb.collection('quiz_attempts').doc(id).get();
    if (!attemptDoc.exists) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }

    const attemptData = attemptDoc.data()!;
    if (!attemptData.completed) {
      return NextResponse.json({ error: 'Certificate not generated yet (quiz incomplete)' }, { status: 400 });
    }

    // Fetch the quiz to find the workshopId
    let workshopTitle = 'Workshop';
    if (attemptData.quizId) {
      const quizDoc = await adminDb.collection('quizzes').doc(attemptData.quizId).get();
      if (quizDoc.exists) {
        const quizData = quizDoc.data()!;
        if (quizData.workshopId) {
          const wsDoc = await adminDb.collection('workshops').doc(quizData.workshopId).get();
          if (wsDoc.exists) {
            workshopTitle = wsDoc.data()!.title;
          }
        }
      }
    }

    const result = {
      id: attemptData.id,
      userName: attemptData.userName,
      score: attemptData.score,
      totalQuestions: attemptData.totalQuestions,
      percentage: attemptData.percentage,
      submittedAt: attemptData.submittedAt,
      completed: attemptData.completed,
      workshopTitle,
    };

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error fetching certificate:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
