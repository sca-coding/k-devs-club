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
    const now = new Date();

    const quizzesSnapshot = await adminDb.collection('quizzes').get();
    let totalQuizzes = 0;
    let publishedQuizzes = 0;
    let activeQuizzes = 0;
    let expiredQuizzes = 0;

    quizzesSnapshot.forEach((doc) => {
      const data = doc.data();
      totalQuizzes++;
      if (data.status === 'published') {
        publishedQuizzes++;
        const startDate = new Date(data.startDate);
        const endDate = new Date(data.endDate);
        if (now >= startDate && now <= endDate) {
          activeQuizzes++;
        } else if (now > endDate) {
          expiredQuizzes++;
        }
      }
    });

    const attemptsSnapshot = await adminDb.collection('quiz_attempts').get();
    let totalParticipants = attemptsSnapshot.size;
    let completedAttempts = 0;
    let totalScorePercent = 0;
    let highestScorePercent = 0;

    attemptsSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.completed) {
        completedAttempts++;
        const pct = data.percentage || 0;
        totalScorePercent += pct;
        if (pct > highestScorePercent) {
          highestScorePercent = pct;
        }
      }
    });

    const averageScore = completedAttempts > 0 ? Math.round(totalScorePercent / completedAttempts) : 0;

    return NextResponse.json({
      totalQuizzes,
      publishedQuizzes,
      activeQuizzes,
      expiredQuizzes,
      totalParticipants,
      completedAttempts,
      averageScore,
      highestScore: highestScorePercent,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Unauthorized') ? 401 : 500 });
  }
}
