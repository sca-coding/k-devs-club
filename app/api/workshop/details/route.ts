import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const workshopId = searchParams.get('workshopId');

    if (!workshopId) {
      return NextResponse.json({ error: 'Workshop ID is required' }, { status: 400 });
    }

    // 1. Fetch workshop details
    const wsDoc = await adminDb.collection('workshops').doc(workshopId).get();
    if (!wsDoc.exists) {
      return NextResponse.json({ error: 'Workshop not found' }, { status: 404 });
    }
    const workshopData = { id: wsDoc.id, ...wsDoc.data() };

    // 2. Fetch quizzes associated with this workshop
    const quizzesSnap = await adminDb
      .collection('quizzes')
      .where('workshopId', '==', workshopId)
      .get();

    const quizzes: any[] = [];
    for (const qDoc of quizzesSnap.docs) {
      const qData = qDoc.data();
      const quizId = qDoc.id;

      // 3. Fetch completed attempts for this quiz
      const attemptsSnap = await adminDb
        .collection('quiz_attempts')
        .where('quizId', '==', quizId)
        .where('completed', '==', true)
        .get();

      const attemptsList: any[] = [];
      attemptsSnap.forEach((doc) => {
        const data = doc.data();
        let duration = data.duration;
        if (duration === undefined) {
          if (data.submittedAt && data.startedAt) {
            duration = Math.max(0, Math.round((new Date(data.submittedAt).getTime() - new Date(data.startedAt).getTime()) / 1000));
          } else {
            duration = 0;
          }
        }

        attemptsList.push({
          id: doc.id,
          userName: data.userName || 'Participant',
          score: data.score || 0,
          totalQuestions: data.totalQuestions || 0,
          percentage: data.percentage || 0,
          duration,
          submittedAt: data.submittedAt || null,
        });
      });

      // Sort: Highest marks -> Fastest completion time -> Earliest submission
      attemptsList.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.duration !== b.duration) return a.duration - b.duration;
        const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
        const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
        return timeA - timeB;
      });

      const top3 = attemptsList.slice(0, 3).map((item, idx) => ({
        ...item,
        rank: idx + 1,
      }));

      quizzes.push({
        id: quizId,
        title: qData.title || 'Workshop Quiz Competition',
        description: qData.description || '',
        totalQuestions: qData.totalQuestions || 0,
        totalParticipants: attemptsList.length,
        top3,
      });
    }

    return NextResponse.json({
      workshop: workshopData,
      quizzes,
    });
  } catch (error: any) {
    console.error('Error fetching workshop details & quiz winners:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
