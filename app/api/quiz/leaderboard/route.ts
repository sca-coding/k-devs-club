import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get('quizId');

    if (!quizId) {
      return NextResponse.json({ error: 'Quiz ID is required' }, { status: 400 });
    }

    const snapshot = await adminDb
      .collection('quiz_attempts')
      .where('quizId', '==', quizId)
      .get();

    const list: any[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      
      // Calculate completion duration in seconds
      let duration = data.duration;
      if (duration === undefined) {
        if (data.submittedAt && data.startedAt) {
          duration = Math.max(0, Math.round((new Date(data.submittedAt).getTime() - new Date(data.startedAt).getTime()) / 1000));
        } else {
          duration = 0;
        }
      }

      list.push({
        id: doc.id,
        userName: data.userName,
        score: data.score || 0,
        totalQuestions: data.totalQuestions || 0,
        percentage: data.percentage || 0,
        correct: data.correct !== undefined ? data.correct : (data.score || 0),
        wrong: data.wrong !== undefined ? data.wrong : ((data.totalQuestions || 0) - (data.score || 0)),
        duration,
        submittedAt: data.submittedAt || null,
        startedAt: data.startedAt,
        completed: data.completed || false,
      });
    });

    // Ranking Logic for completed quizzes:
    // 1. Highest Marks (score) first.
    // 2. If same marks, lowest duration (completion time) first.
    // 3. If same duration, earliest submission time (submittedAt) first.
    const completedList = list.filter(item => item.completed);
    completedList.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (a.duration !== b.duration) {
        return a.duration - b.duration;
      }
      const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
      const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
      return timeA - timeB;
    });

    // Assign ranks
    const rankedCompleted = completedList.map((item, index) => ({
      ...item,
      rank: index + 1,
    }));

    // In progress list
    const inProgressList = list
      .filter(item => !item.completed)
      .map(item => ({
        ...item,
        rank: rankedCompleted.length + 1,
      }));

    // Combine both for leaderboard view
    const leaderboard = [...rankedCompleted, ...inProgressList];
    const top3 = rankedCompleted.slice(0, 3);

    return NextResponse.json({ top3, leaderboard });
  } catch (error: any) {
    console.error('Error in leaderboard API:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
