import {
  AchievementSpec,
  AssessmentAttempt,
  Question,
  QuestionEvaluation,
  QuestionFormat,
  StudentAnswerPayload,
  TopicId,
  WhitespaceMode,
} from '../types';
import { TOPICS } from '../data/topics';

export const FORMAT_LABELS: Record<QuestionFormat, string> = {
  mcq: 'Multiple Choice',
  true_false: 'True / False',
  predict_output: 'Predict the Output',
  find_error: 'Find the Error',
  debug_code: 'Debug the Code',
  guess_output: 'Guess the Output',
  fill_blanks: 'Fill in the Missing Code',
  code_arrangement: 'Arrange Code Statements',
  coding_challenge: 'Coding Challenge',
};

export function normalizeTextOutput(raw: string, mode: WhitespaceMode = 'trim'): string {
  const unified = raw.replace(/\r\n/g, '\n');
  if (mode === 'exact') return unified;
  if (mode === 'ignore_whitespace') return unified.replace(/\s+/g, '');
  return unified
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

export function isAnswerAttempted(question: Question, answer?: StudentAnswerPayload): boolean {
  if (!answer) return false;
  switch (question.format) {
    case 'mcq':
      return typeof answer.mcqIndex === 'number' && answer.mcqIndex >= 0;
    case 'true_false':
      return typeof answer.tfChoice === 'boolean';
    case 'predict_output':
    case 'guess_output':
      return typeof answer.textOutput === 'string' && answer.textOutput.trim().length > 0;
    case 'find_error':
      return (
        typeof answer.errorLine === 'number' ||
        typeof answer.errorReasonIndex === 'number'
      );
    case 'debug_code':
    case 'coding_challenge':
      return typeof answer.code === 'string' && answer.code.trim().length > 0;
    case 'fill_blanks':
      return (
        Array.isArray(answer.blankValues) &&
        answer.blankValues.some((v) => v.trim().length > 0)
      );
    case 'code_arrangement':
      return Array.isArray(answer.arrangedOrder) && answer.arrangedOrder.length > 0;
  }
}

export function evaluateQuestionLocally(
  question: Question,
  answer?: StudentAnswerPayload,
  defaultWhitespaceMode: WhitespaceMode = 'trim'
): QuestionEvaluation {
  const attempted = isAnswerAttempted(question, answer);
  if (!attempted || !answer) {
    return {
      questionId: question.id,
      attempted: false,
      isCorrect: false,
      marksEarned: 0,
      maxMarks: question.marks,
    };
  }

  switch (question.format) {
    case 'mcq': {
      const isCorrect = answer.mcqIndex === question.correctIndex;
      return {
        questionId: question.id,
        attempted: true,
        isCorrect,
        marksEarned: isCorrect ? question.marks : 0,
        maxMarks: question.marks,
      };
    }

    case 'true_false': {
      const selectionCorrect = answer.tfChoice === question.correctAnswer;
      const justText = (answer.tfJustification || '').trim().toLowerCase();
      const matched = question.justificationKeywords.filter((kw) =>
        justText.includes(kw.toLowerCase())
      );
      let justificationScore = 0;
      if (justText.length >= 8) {
        if (matched.length >= 2) justificationScore = 1;
        else if (matched.length === 1) justificationScore = 0.5;
        else if (justText.split(/\s+/).length >= 6) justificationScore = 0.25;
      }

      const selectionMarks = selectionCorrect ? question.marks * 0.5 : 0;
      const justMarks = question.marks * 0.5 * justificationScore;
      const marksEarned = Math.round((selectionMarks + justMarks) * 100) / 100;
      const isCorrect = selectionCorrect && justificationScore >= 0.5;

      return {
        questionId: question.id,
        attempted: true,
        isCorrect,
        marksEarned,
        maxMarks: question.marks,
        tfSelectionCorrect: selectionCorrect,
        tfJustificationScore: justificationScore,
        tfMatchedKeywords: matched,
      };
    }

    case 'predict_output':
    case 'guess_output': {
      const mode = answer.whitespaceMode ?? defaultWhitespaceMode;
      const normStudent = normalizeTextOutput(answer.textOutput ?? '', mode);
      const normExpected = normalizeTextOutput(question.expectedOutput, mode);
      const isCorrect = normStudent === normExpected;
      return {
        questionId: question.id,
        attempted: true,
        isCorrect,
        marksEarned: isCorrect ? question.marks : 0,
        maxMarks: question.marks,
      };
    }

    case 'find_error': {
      const lineOk = answer.errorLine === question.errorLineNumber;
      const reasonOk = answer.errorReasonIndex === question.correctErrorOptionIndex;
      const earned =
        (lineOk ? question.marks * 0.4 : 0) + (reasonOk ? question.marks * 0.6 : 0);
      const marksEarned = Math.round(earned * 100) / 100;
      return {
        questionId: question.id,
        attempted: true,
        isCorrect: lineOk && reasonOk,
        marksEarned,
        maxMarks: question.marks,
        errorLineCorrect: lineOk,
        errorReasonCorrect: reasonOk,
      };
    }

    case 'fill_blanks': {
      const vals = answer.blankValues ?? [];
      const blankResults = question.blanks.map((blank, idx) => {
        const studentVal = (vals[idx] ?? '').trim().replace(/\s+/g, ' ');
        return blank.acceptedAnswers.some(
          (acc) => acc.trim().replace(/\s+/g, ' ') === studentVal
        );
      });
      const correctCount = blankResults.filter(Boolean).length;
      const ratio = question.blanks.length > 0 ? correctCount / question.blanks.length : 0;
      const marksEarned = Math.round(question.marks * ratio * 100) / 100;
      const isCorrect = correctCount === question.blanks.length;

      return {
        questionId: question.id,
        attempted: true,
        isCorrect,
        marksEarned,
        maxMarks: question.marks,
        blankResults,
      };
    }

    case 'code_arrangement': {
      const order = answer.arrangedOrder ?? [];
      const isCorrect =
        order.length === question.orderedLines.length &&
        order.every((lineIdx, pos) => question.orderedLines[lineIdx] === question.orderedLines[pos]);
      return {
        questionId: question.id,
        attempted: true,
        isCorrect,
        marksEarned: isCorrect ? question.marks : 0,
        maxMarks: question.marks,
      };
    }

    case 'debug_code':
    case 'coding_challenge': {
      return {
        questionId: question.id,
        attempted: true,
        isCorrect: false,
        marksEarned: 0,
        maxMarks: question.marks,
      };
    }
  }
}

export async function evaluateQuestionWithBackend(
  question: Question,
  answer?: StudentAnswerPayload,
  defaultWhitespaceMode: WhitespaceMode = 'trim'
): Promise<QuestionEvaluation> {
  if (question.format !== 'debug_code' && question.format !== 'coding_challenge') {
    return evaluateQuestionLocally(question, answer, defaultWhitespaceMode);
  }

  const attempted = isAnswerAttempted(question, answer);
  if (!attempted || !answer?.code) {
    return {
      questionId: question.id,
      attempted: false,
      isCorrect: false,
      marksEarned: 0,
      maxMarks: question.marks,
    };
  }

  const endpoint =
    question.format === 'debug_code' ? '/api/evaluate-debug' : '/api/evaluate-cpp';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questionId: question.id,
      code: answer.code,
      mode: 'submit',
    }),
  });

  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({}));
    throw new Error(errPayload.error || 'Failed to evaluate C++ code on backend service.');
  }

  const data = await res.json();
  const totalCount: number = data.totalCount || 1;
  const passedCount: number = data.passedCount || 0;
  const allPassed: boolean = Boolean(data.allPassed);
  const marksEarned = Math.round((question.marks * (passedCount / totalCount)) * 100) / 100;

  return {
    questionId: question.id,
    attempted: true,
    isCorrect: allPassed,
    marksEarned,
    maxMarks: question.marks,
    compileError: data.compileError,
    testCaseResults: data.results,
  };
}

export function computeStreakDays(attempts: AssessmentAttempt[]): number {
  if (attempts.length === 0) return 0;
  const dayKeys = Array.from(
    new Set(
      attempts.map((a) => {
        const d = new Date(a.completedAt);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
      })
    )
  ).sort((a, b) => (a > b ? -1 : 1));

  if (dayKeys.length === 0) return 0;

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(today.getDate()).padStart(2, '0')}`;
  const yesterday = new Date(today.getTime() - 86400000);
  const yesterdayKey = `${yesterday.getFullYear()}-${String(
    yesterday.getMonth() + 1
  ).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  if (dayKeys[0] !== todayKey && dayKeys[0] !== yesterdayKey) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < dayKeys.length; i++) {
    const prev = new Date(dayKeys[i - 1] + 'T00:00:00');
    const curr = new Date(dayKeys[i] + 'T00:00:00');
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function computeDashboardMetrics(attempts: AssessmentAttempt[]) {
  const totalQuizzes = attempts.length;
  if (totalQuizzes === 0) {
    return {
      totalQuizzes: 0,
      averageScore: 0,
      accuracyPercentage: 0,
      streakDays: 0,
      totalPoints: 0,
      topicStats: TOPICS.map((t) => ({
        topicId: t.id,
        title: t.title,
        attempted: 0,
        correct: 0,
        accuracy: 0,
      })),
    };
  }

  const totalPct = attempts.reduce((acc, a) => acc + a.percentage, 0);
  const averageScore = Math.round(totalPct / totalQuizzes);

  const totalAttemptedQs = attempts.reduce(
    (acc, a) => acc + a.correctCount + a.incorrectCount,
    0
  );
  const totalCorrectQs = attempts.reduce((acc, a) => acc + a.correctCount, 0);
  const accuracyPercentage =
    totalAttemptedQs > 0 ? Math.round((totalCorrectQs / totalAttemptedQs) * 100) : 0;

  const totalPoints = Math.round(
    attempts.reduce((acc, a) => acc + a.marksObtained * 10, 0)
  );

  const topicMap = new Map<TopicId, { attempted: number; correct: number }>();
  for (const t of TOPICS) {
    topicMap.set(t.id, { attempted: 0, correct: 0 });
  }
  for (const attempt of attempts) {
    for (const tb of attempt.topicBreakdown) {
      const entry = topicMap.get(tb.topicId);
      if (entry) {
        entry.attempted += tb.total;
        entry.correct += tb.correct;
      }
    }
  }

  const topicStats = TOPICS.map((t) => {
    const s = topicMap.get(t.id) ?? { attempted: 0, correct: 0 };
    return {
      topicId: t.id,
      title: t.title,
      attempted: s.attempted,
      correct: s.correct,
      accuracy: s.attempted > 0 ? Math.round((s.correct / s.attempted) * 100) : 0,
    };
  });

  return {
    totalQuizzes,
    averageScore,
    accuracyPercentage,
    streakDays: computeStreakDays(attempts),
    totalPoints,
    topicStats,
  };
}

export const ACHIEVEMENTS: AchievementSpec[] = [
  {
    id: 'first_compile',
    title: 'First Assessment',
    description: 'Complete your first C++ practice quiz or mock examination.',
    pointsReward: 50,
    checkUnlocked: (attempts) => attempts.length >= 1,
  },
  {
    id: 'mock_ready',
    title: 'Exam Simulation',
    description: 'Complete a full timed university-style Mock Exam.',
    pointsReward: 100,
    checkUnlocked: (attempts) => attempts.some((a) => a.mode === 'mock_exam'),
  },
  {
    id: 'perfect_session',
    title: 'Zero-Defect Run',
    description: 'Score 100% on any practice set or mock exam.',
    pointsReward: 150,
    checkUnlocked: (attempts) => attempts.some((a) => a.percentage === 100),
  },
  {
    id: 'topic_explorer',
    title: 'Curriculum Explorer',
    description: 'Attempt questions across at least 6 different C++ topics.',
    pointsReward: 120,
    checkUnlocked: (attempts) => {
      const topics = new Set<TopicId>();
      attempts.forEach((a) =>
        a.topicBreakdown.forEach((tb) => {
          if (tb.total > 0) topics.add(tb.topicId);
        })
      );
      return topics.size >= 6;
    },
  },
  {
    id: 'streak_three',
    title: 'Consistent Coder',
    description: 'Maintain a 3-day learning streak.',
    pointsReward: 100,
    checkUnlocked: (attempts) => computeStreakDays(attempts) >= 3,
  },
  {
    id: 'module_scholar',
    title: 'Theory Mastery',
    description: 'Review at least 5 core C++ modules in Learning Mode.',
    pointsReward: 80,
    checkUnlocked: (_attempts, learnedCount) => learnedCount >= 5,
  },
  {
    id: 'ten_quizzes',
    title: 'Dedicated Scholar',
    description: 'Complete 10 graded assessment sessions.',
    pointsReward: 200,
    checkUnlocked: (attempts) => attempts.length >= 10,
  },
];

const LEVEL_TITLES = [
  'Syntax Novice',
  'Control Flow Apprentice',
  'Loop Architect',
  'Function Specialist',
  'Memory & Array Analyst',
  'C++ Mastery Fellow',
];

export function computeGamification(
  attempts: AssessmentAttempt[],
  learnedTopicsCount: number,
  dailyGoalTarget: number
) {
  const assessmentXp = Math.round(
    attempts.reduce((sum, a) => sum + a.marksObtained * 10, 0)
  );
  const lessonXp = learnedTopicsCount * 25;
  const achievementXp = ACHIEVEMENTS.reduce(
    (sum, ach) => (ach.checkUnlocked(attempts, learnedTopicsCount) ? sum + ach.pointsReward : sum),
    0
  );
  const totalXp = assessmentXp + lessonXp + achievementXp;

  const xpPerLevel = 250;
  const level = Math.floor(totalXp / xpPerLevel) + 1;
  const levelTitle = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  const xpIntoLevel = totalXp % xpPerLevel;
  const levelProgressPct = Math.round((xpIntoLevel / xpPerLevel) * 100);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayQuizzes = attempts.filter((a) => a.completedAt.slice(0, 10) === todayStr).length;
  const dailyProgressPct = Math.min(100, Math.round((todayQuizzes / Math.max(1, dailyGoalTarget)) * 100));

  // Real 7-day weekly performance chart series
  const weeklySeries: {
    dayLabel: string;
    dateKey: string;
    quizzes: number;
    avgScore: number;
    xpEarned: number;
  }[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(Date.now() - offset * 86400000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayAttempts = attempts.filter((a) => {
      const ad = new Date(a.completedAt);
      const aKey = `${ad.getFullYear()}-${String(ad.getMonth() + 1).padStart(2, '0')}-${String(
        ad.getDate()
      ).padStart(2, '0')}`;
      return aKey === key;
    });

    const avgScore =
      dayAttempts.length > 0
        ? Math.round(dayAttempts.reduce((s, a) => s + a.percentage, 0) / dayAttempts.length)
        : 0;
    const xpEarned = Math.round(dayAttempts.reduce((s, a) => s + a.marksObtained * 10, 0));

    weeklySeries.push({
      dayLabel,
      dateKey: key,
      quizzes: dayAttempts.length,
      avgScore,
      xpEarned,
    });
  }

  return {
    totalXp,
    level,
    levelTitle,
    xpIntoLevel,
    xpForNextLevel: xpPerLevel,
    levelProgressPct,
    todayQuizzes,
    dailyGoalTarget,
    dailyProgressPct,
    weeklySeries,
  };
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.max(0, totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
