import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

// Start a quiz attempt
export async function POST(req: NextRequest) {
  try {
    const { quizId, qrCode, userName } = await req.json();

    if (!quizId || !qrCode || !userName) {
      return NextResponse.json({ error: 'Quiz ID, QR Code, and Name are required' }, { status: 400 });
    }

    // Check if quiz exists and is active
    const quizDoc = await adminDb.collection('quizzes').doc(quizId).get();
    if (!quizDoc.exists) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
    }
    const quiz = quizDoc.data()!;
    if (quiz.status !== 'published') {
      return NextResponse.json({ error: 'Quiz is not active' }, { status: 400 });
    }

    const now = new Date();
    const startDate = new Date(quiz.startDate);
    const endDate = new Date(quiz.endDate);

    if (now < startDate) {
      return NextResponse.json({ error: 'Quiz has not started yet' }, { status: 400 });
    }
    if (now > endDate) {
      return NextResponse.json({ error: 'Quiz has already ended' }, { status: 400 });
    }

    const attemptId = `${quizId}_${qrCode}`;
    const attemptDoc = await adminDb.collection('quiz_attempts').doc(attemptId).get();

    if (attemptDoc.exists) {
      const attemptData = attemptDoc.data()!;
      if (attemptData.completed) {
        return NextResponse.json({ error: 'You have already completed this quiz', completed: true }, { status: 400 });
      }
      // Resume existing active attempt
      const targetEndTime = new Date(attemptData.startedAt).getTime() + quiz.duration * 60 * 1000;
      if (Date.now() >= targetEndTime) {
        // Automatically submit expired attempt
        const result = await autoSubmitQuiz(quizId, attemptId, attemptData.startedAt, attemptData.userName, attemptData.answers || {});
        return NextResponse.json({ ...result, expired: true });
      }

      // Fetch questions without correctOption
      const questionsSnapshot = await adminDb
        .collection('quizzes')
        .doc(quizId)
        .collection('questions')
        .orderBy('orderNo', 'asc')
        .get();

      const questions: any[] = [];
      questionsSnapshot.forEach((qDoc) => {
        const qData = qDoc.data();
        questions.push({
          id: qDoc.id,
          question: qData.question,
          optionA: qData.optionA,
          optionB: qData.optionB,
          optionC: qData.optionC,
          optionD: qData.optionD,
          orderNo: qData.orderNo,
        });
      });

      if (attemptData.questionOrder && Array.isArray(attemptData.questionOrder)) {
        questions.sort((a, b) => {
          const idxA = attemptData.questionOrder.indexOf(a.id);
          const idxB = attemptData.questionOrder.indexOf(b.id);
          return idxA - idxB;
        });
      }

      return NextResponse.json({
        attemptId,
        startedAt: attemptData.startedAt,
        duration: quiz.duration,
        targetEndTime,
        questions,
        answers: attemptData.answers || {},
      });
    }

    const questionsSnapshot = await adminDb
      .collection('quizzes')
      .doc(quizId)
      .collection('questions')
      .orderBy('orderNo', 'asc')
      .get();

    const questions: any[] = [];
    questionsSnapshot.forEach((qDoc) => {
      const qData = qDoc.data();
      questions.push({
        id: qDoc.id,
        question: qData.question,
        optionA: qData.optionA,
        optionB: qData.optionB,
        optionC: qData.optionC,
        optionD: qData.optionD,
        orderNo: qData.orderNo,
      });
    });

    // Fisher-Yates Shuffle Algorithm to ensure perfect randomness and no duplicate/missing questions
    for (let i = questions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = questions[i];
      questions[i] = questions[j];
      questions[j] = temp;
    }

    // Create new attempt
    const attemptData = {
      id: attemptId,
      quizId,
      qrCode,
      userName,
      startedAt: now.toISOString(),
      completed: false,
      score: 0,
      totalQuestions: 0,
      percentage: 0,
      answers: {},
      questionOrder: questions.map((q) => q.id),
      createdAt: now.toISOString(),
    };

    await adminDb.collection('quiz_attempts').doc(attemptId).set(attemptData);

    const targetEndTime = now.getTime() + quiz.duration * 60 * 1000;

    return NextResponse.json({
      attemptId,
      startedAt: attemptData.startedAt,
      duration: quiz.duration,
      targetEndTime,
      questions,
      answers: {},
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Get active attempt status / timer check
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get('quizId');
    const qrCode = searchParams.get('qrCode');

    if (!quizId || !qrCode) {
      return NextResponse.json({ error: 'Quiz ID and QR Code are required' }, { status: 400 });
    }

    const quizDoc = await adminDb.collection('quizzes').doc(quizId).get();
    if (!quizDoc.exists) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
    }
    const quiz = quizDoc.data()!;

    const attemptId = `${quizId}_${qrCode}`;
    const attemptDoc = await adminDb.collection('quiz_attempts').doc(attemptId).get();

    if (!attemptDoc.exists) {
      return NextResponse.json({ notStarted: true });
    }

    const attemptData = attemptDoc.data()!;
    if (attemptData.completed) {
      return NextResponse.json({ completed: true, ...attemptData });
    }

    const targetEndTime = new Date(attemptData.startedAt).getTime() + quiz.duration * 60 * 1000;
    if (Date.now() >= targetEndTime) {
      // Auto submit
      const result = await autoSubmitQuiz(quizId, attemptId, attemptData.startedAt, attemptData.userName, attemptData.answers || {});
      return NextResponse.json({ ...result, expired: true });
    }

    return NextResponse.json({
      completed: false,
      startedAt: attemptData.startedAt,
      targetEndTime,
      answers: attemptData.answers || {},
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Submit answers (regular or partial update)
export async function PUT(req: NextRequest) {
  try {
    const { quizId, qrCode, answers, submit } = await req.json();

    if (!quizId || !qrCode) {
      return NextResponse.json({ error: 'Quiz ID and QR Code are required' }, { status: 400 });
    }

    const attemptId = `${quizId}_${qrCode}`;
    const attemptDoc = await adminDb.collection('quiz_attempts').doc(attemptId).get();

    if (!attemptDoc.exists) {
      return NextResponse.json({ error: 'Attempt not found' }, { status: 404 });
    }

    const attemptData = attemptDoc.data()!;
    if (attemptData.completed) {
      return NextResponse.json({ completed: true, ...attemptData });
    }

    const quizDoc = await adminDb.collection('quizzes').doc(quizId).get();
    const quiz = quizDoc.data()!;

    const targetEndTime = new Date(attemptData.startedAt).getTime() + quiz.duration * 60 * 1000;
    const isExpired = Date.now() >= targetEndTime;

    // Save answers
    const mergedAnswers = { ...(attemptData.answers || {}), ...answers };

    if (submit || isExpired) {
      const result = await autoSubmitQuiz(quizId, attemptId, attemptData.startedAt, attemptData.userName, mergedAnswers);
      return NextResponse.json({ ...result, expired: isExpired });
    }

    // Just save progress
    await adminDb.collection('quiz_attempts').doc(attemptId).update({
      answers: mergedAnswers,
    });

    return NextResponse.json({ success: true, answers: mergedAnswers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Helper to evaluate and submit quiz
async function autoSubmitQuiz(quizId: string, attemptId: string, startedAt: string, userName: string, answers: any) {
  const questionsSnapshot = await adminDb
    .collection('quizzes')
    .doc(quizId)
    .collection('questions')
    .orderBy('orderNo', 'asc')
    .get();

  let totalQuestions = 0;
  let correct = 0;

  questionsSnapshot.forEach((qDoc) => {
    totalQuestions++;
    const qData = qDoc.data();
    const correctOpt = qData.correctOption;
    const userOpt = answers[qDoc.id];

    if (userOpt === correctOpt) {
      correct++;
    }
  });

  const wrong = totalQuestions - correct;
  const percentage = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;
  const submittedAt = new Date().toISOString();
  const duration = Math.max(0, Math.round((new Date(submittedAt).getTime() - new Date(startedAt).getTime()) / 1000));

  const finalData = {
    completed: true,
    score: correct,
    totalQuestions,
    percentage,
    answers,
    submittedAt,
    correct,
    wrong,
    duration,
  };

  await adminDb.collection('quiz_attempts').doc(attemptId).update(finalData);

  return {
    id: attemptId,
    quizId,
    userName,
    startedAt,
    ...finalData,
  };
}
