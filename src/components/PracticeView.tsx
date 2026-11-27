import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  AiTutorSeed,
  AssessmentAttempt,
  DifficultyLevel,
  Question,
  QuestionEvaluation,
  QuestionFormat,
  StudentAnswerPayload,
  TopicId,
  UserProfile,
} from '../types';
import { QUESTIONS } from '../data/questions';
import { TOPICS, TOPIC_MAP } from '../data/topics';
import {
  evaluateQuestionWithBackend,
  FORMAT_LABELS,
  formatDuration,
} from '../utils/evaluation';
import { QuestionRenderer } from './QuestionRenderer';

export interface PracticeLaunchPreset {
  questions?: Question[];
  topicId?: TopicId;
  title?: string;
  nonce: number;
}

interface PracticeViewProps {
  profile: UserProfile;
  preset: PracticeLaunchPreset | null;
  onCompleteAttempt: (attempt: AssessmentAttempt) => void;
  onOpenAiTutor?: (seed: AiTutorSeed) => void;
}

function buildInitialAnswer(q: Question): StudentAnswerPayload {
  if (q.format === 'code_arrangement') return { arrangedOrder: [...q.initialOrder] };
  if (q.format === 'debug_code') return { code: q.buggyCode };
  if (q.format === 'coding_challenge') return { code: q.starterCode };
  return {};
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  profile,
  preset,
  onCompleteAttempt,
  onOpenAiTutor,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<TopicId | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | 'All'>(
    profile.preferredDifficulty
  );
  const [selectedFormat, setSelectedFormat] = useState<QuestionFormat | 'all'>('all');
  const [questionLimit, setQuestionLimit] = useState<number>(6);
  const [immediateFeedback, setImmediateFeedback] = useState<boolean>(true);

  const [sessionTitle, setSessionTitle] = useState<string>('C++ Practice Session');
  const [sessionQuestions, setSessionQuestions] = useState<Question[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, StudentAnswerPayload>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [evalMap, setEvalMap] = useState<Record<string, QuestionEvaluation>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [startedAtIso, setStartedAtIso] = useState('');
  const [checkingSingle, setCheckingSingle] = useState(false);
  const [submittingAll, setSubmittingAll] = useState(false);

  const startSessionWith = (qs: Question[], title: string) => {
    const initialAnswers: Record<string, StudentAnswerPayload> = {};
    qs.forEach((q) => {
      initialAnswers[q.id] = buildInitialAnswer(q);
    });
    setSessionTitle(title);
    setSessionQuestions(qs);
    setCurrentIdx(0);
    setAnswers(initialAnswers);
    setCheckedMap({});
    setEvalMap({});
    setElapsedSeconds(0);
    setStartedAtIso(new Date().toISOString());
  };

  useEffect(() => {
    if (!preset) return;
    if (preset.questions && preset.questions.length > 0) {
      startSessionWith(preset.questions, preset.title || 'Custom Practice Set');
    } else if (preset.topicId) {
      const topicQs = QUESTIONS.filter((q) => q.topicId === preset.topicId);
      const tTitle = TOPIC_MAP.get(preset.topicId)?.title ?? 'Topic Practice';
      setSelectedTopic(preset.topicId);
      if (topicQs.length > 0) {
        startSessionWith(topicQs, `${tTitle} — Practice`);
      }
    }
  }, [preset]);

  useEffect(() => {
    if (!sessionQuestions) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionQuestions]);

  const matchingPool = useMemo(() => {
    return QUESTIONS.filter((q) => {
      if (selectedTopic !== 'all' && q.topicId !== selectedTopic) return false;
      if (selectedDifficulty !== 'All' && q.difficulty !== selectedDifficulty) return false;
      if (selectedFormat !== 'all' && q.format !== selectedFormat) return false;
      return true;
    });
  }, [selectedTopic, selectedDifficulty, selectedFormat]);

  const handleLaunchConfigured = () => {
    if (matchingPool.length === 0) return;
    const chosen = matchingPool.slice(0, Math.min(questionLimit, matchingPool.length));
    const title =
      selectedTopic === 'all'
        ? selectedFormat === 'all'
          ? 'Mixed Fundamentals Practice'
          : `${FORMAT_LABELS[selectedFormat]} Practice`
        : `${TOPIC_MAP.get(selectedTopic)?.title} Practice`;
    startSessionWith(chosen, title);
  };

  if (!sessionQuestions) {
    return (
      <div className="space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-5 space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Practice Studio</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Configure a focused C++ practice session by topic, difficulty, or question format.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <SlidersHorizontal className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE]" />
              <span>Session Configuration</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Curriculum Topic
                </label>
                <select
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value as TopicId | 'all')}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                >
                  <option value="all">All 16 Topics (Mixed)</option>
                  {TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.order}. {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Difficulty Level
                </label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) =>
                    setSelectedDifficulty(e.target.value as DifficultyLevel | 'All')
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                >
                  <option value="All">All Levels</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Question Format
                </label>
                <select
                  value={selectedFormat}
                  onChange={(e) => setSelectedFormat(e.target.value as QuestionFormat | 'all')}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                >
                  <option value="all">All 9 Formats</option>
                  {(Object.keys(FORMAT_LABELS) as QuestionFormat[]).map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {FORMAT_LABELS[fmt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Number of Questions
                </label>
                <select
                  value={questionLimit}
                  onChange={(e) => setQuestionLimit(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
                >
                  <option value={3}>3 Questions (Quick Drill)</option>
                  <option value={6}>6 Questions (Standard)</option>
                  <option value={10}>10 Questions (Extended)</option>
                  <option value={20}>Up to 20 Questions</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Feedback Mode
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setImmediateFeedback(true)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    immediateFeedback
                      ? 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-xs font-semibold">Immediate Feedback</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Check each answer and inspect dry-run explanations as you go.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setImmediateFeedback(false)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    !immediateFeedback
                      ? 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-xs font-semibold">Post-Submission Review</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Answer all questions first, then view full analytics and grades.
                  </div>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--border-subtle)]">
              <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                {matchingPool.length} matching questions available
              </span>
              <button
                type="button"
                disabled={matchingPool.length === 0}
                onClick={handleLaunchConfigured}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-40 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <Play className="w-4 h-4" />
                <span>Start Practice Session</span>
              </button>
            </div>
          </div>

          {/* Quick Format Presets */}
          <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Quick Format Drills
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Jump directly into a specific interaction format.
            </p>
            <div className="space-y-2 pt-1">
              {(Object.keys(FORMAT_LABELS) as QuestionFormat[]).map((fmt) => {
                const count = QUESTIONS.filter((q) => q.format === fmt).length;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      const qs = QUESTIONS.filter((q) => q.format === fmt);
                      startSessionWith(qs, `${FORMAT_LABELS[fmt]} Drill`);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] flex items-center justify-between text-xs transition-colors"
                  >
                    <span className="font-medium text-[var(--text-primary)]">{FORMAT_LABELS[fmt]}</span>
                    <span className="font-mono tabular-nums text-[var(--text-muted)]">{count} Qs</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Practice Runner
  const currentQ = sessionQuestions[currentIdx];
  const currentAns = answers[currentQ.id] ?? {};
  const isChecked = Boolean(checkedMap[currentQ.id]);
  const currentEval = evalMap[currentQ.id];

  const handleCheckCurrent = async () => {
    setCheckingSingle(true);
    try {
      const ev = await evaluateQuestionWithBackend(
        currentQ,
        currentAns,
        profile.defaultWhitespaceMode
      );
      setEvalMap((prev) => ({ ...prev, [currentQ.id]: ev }));
      setCheckedMap((prev) => ({ ...prev, [currentQ.id]: true }));
    } finally {
      setCheckingSingle(false);
    }
  };

  const handleFinishSession = async () => {
    setSubmittingAll(true);
    try {
      const finalEvals: Record<string, QuestionEvaluation> = { ...evalMap };
      for (const q of sessionQuestions) {
        if (!finalEvals[q.id]) {
          finalEvals[q.id] = await evaluateQuestionWithBackend(
            q,
            answers[q.id],
            profile.defaultWhitespaceMode
          );
        } else if (q.format !== 'debug_code' && q.format !== 'coding_challenge') {
          finalEvals[q.id] = await evaluateQuestionWithBackend(
            q,
            answers[q.id],
            profile.defaultWhitespaceMode
          );
        }
      }

      let totalMarks = 0;
      let marksObtained = 0;
      let correctCount = 0;
      let incorrectCount = 0;
      let unattemptedCount = 0;

      const topicAgg = new Map<
        TopicId,
        { topicId: TopicId; total: number; correct: number; marksEarned: number; maxMarks: number }
      >();

      sessionQuestions.forEach((q) => {
        const ev = finalEvals[q.id];
        totalMarks += q.marks;
        marksObtained += ev.marksEarned;
        if (!ev.attempted) unattemptedCount++;
        else if (ev.isCorrect) correctCount++;
        else incorrectCount++;

        const existing = topicAgg.get(q.topicId) ?? {
          topicId: q.topicId,
          total: 0,
          correct: 0,
          marksEarned: 0,
          maxMarks: 0,
        };
        existing.total += 1;
        if (ev.isCorrect) existing.correct += 1;
        existing.marksEarned = Math.round((existing.marksEarned + ev.marksEarned) * 100) / 100;
        existing.maxMarks += q.marks;
        topicAgg.set(q.topicId, existing);
      });

      const roundedMarks = Math.round(marksObtained * 100) / 100;
      const percentage = totalMarks > 0 ? Math.round((roundedMarks / totalMarks) * 100) : 0;

      const attempt: AssessmentAttempt = {
        id: `att-${Date.now()}`,
        mode: 'practice',
        title: sessionTitle,
        startedAt: startedAtIso,
        completedAt: new Date().toISOString(),
        durationSeconds: Math.max(1, elapsedSeconds),
        totalMarks,
        marksObtained: roundedMarks,
        percentage,
        correctCount,
        incorrectCount,
        unattemptedCount,
        questionIds: sessionQuestions.map((q) => q.id),
        answers,
        evaluations: finalEvals,
        topicBreakdown: Array.from(topicAgg.values()),
      };

      setSessionQuestions(null);
      onCompleteAttempt(attempt);
    } finally {
      setSubmittingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Practice Top Strip */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSessionQuestions(null)}
            className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
          <span className="text-sm font-semibold text-[var(--text-primary)]">{sessionTitle}</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[var(--text-secondary)]">
          <span>
            Question {currentIdx + 1} / {sessionQuestions.length}
          </span>
          <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
          <span>{formatDuration(elapsedSeconds)}</span>
        </div>
      </div>

      {/* Question Navigator */}
      <div className="flex flex-wrap items-center gap-2">
        {sessionQuestions.map((q, idx) => {
          const ev = evalMap[q.id];
          const checked = checkedMap[q.id];
          const active = idx === currentIdx;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`w-9 h-9 rounded-xl border text-xs font-mono tabular-nums transition-colors ${
                active
                  ? 'border-[#287C70] bg-[#287C70] text-white'
                  : checked && ev?.isCorrect
                  ? 'border-[#75C9AE] bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE]'
                  : checked && !ev?.isCorrect
                  ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Question Card */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-6">
        <QuestionRenderer
          question={currentQ}
          answer={currentAns}
          onChange={(next) => {
            setAnswers((prev) => ({ ...prev, [currentQ.id]: next }));
            if (checkedMap[currentQ.id]) {
              setCheckedMap((prev) => ({ ...prev, [currentQ.id]: false }));
            }
          }}
          showFeedback={immediateFeedback && isChecked}
          evaluation={currentEval}
          defaultWhitespaceMode={profile.defaultWhitespaceMode}
          editorFontSize={profile.editorFontSize}
          onAsyncEvaluationUpdate={(ev) => {
            setEvalMap((prev) => ({ ...prev, [currentQ.id]: ev }));
            if (immediateFeedback) {
              setCheckedMap((prev) => ({ ...prev, [currentQ.id]: true }));
            }
          }}
        />

        {/* Navigation & Check Bar */}
        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={currentIdx === sessionQuestions.length - 1}
              onClick={() =>
                setCurrentIdx((i) => Math.min(sessionQuestions.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 transition-colors"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {onOpenAiTutor && (
              <button
                type="button"
                onClick={() =>
                  onOpenAiTutor({
                    mode: 'hint',
                    topicTitle: TOPIC_MAP.get(currentQ.topicId)?.title,
                    prompt: `${currentQ.title}: ${currentQ.prompt}`,
                    code:
                      'code' in currentQ
                        ? currentQ.code
                        : 'buggyCode' in currentQ
                        ? currentQ.buggyCode
                        : undefined,
                    nonce: Date.now(),
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[#287C70] dark:text-[#75C9AE] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E8A78C]" />
                <span>AI Hint</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {immediateFeedback && (
              <button
                type="button"
                disabled={checkingSingle}
                onClick={handleCheckCurrent}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#75C9AE] bg-[var(--bg-mint-soft)] hover:opacity-90 text-[#287C70] dark:text-[#75C9AE] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {checkingSingle ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>{checkingSingle ? 'Evaluating...' : 'Check Answer'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={submittingAll}
              onClick={handleFinishSession}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              {submittingAll && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submittingAll ? 'Grading Session...' : 'Finish & View Analytics'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
