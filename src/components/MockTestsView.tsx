import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Flag,
  GraduationCap,
  Loader2,
  Play,
  Send,
} from 'lucide-react';
import {
  ActiveMockExamState,
  AssessmentAttempt,
  Question,
  QuestionEvaluation,
  StudentAnswerPayload,
  TopicId,
  UserProfile,
} from '../types';
import { QUESTION_MAP, QUESTIONS } from '../data/questions';
import {
  evaluateQuestionWithBackend,
  formatDuration,
  isAnswerAttempted,
} from '../utils/evaluation';
import { QuestionRenderer } from './QuestionRenderer';

interface MockTestsViewProps {
  profile: UserProfile;
  activeExam: ActiveMockExamState | null;
  onUpdateActiveExam: (state: ActiveMockExamState | null) => void;
  onCompleteExam: (attempt: AssessmentAttempt) => void;
}

function buildBalancedExamQuestions(count: number): Question[] {
  const formatBuckets = new Map<string, Question[]>();
  QUESTIONS.forEach((q) => {
    const list = formatBuckets.get(q.format) ?? [];
    list.push(q);
    formatBuckets.set(q.format, list);
  });

  const selected: Question[] = [];
  const usedIds = new Set<string>();

  let round = 0;
  while (selected.length < count && round < 10) {
    for (const [, list] of formatBuckets) {
      if (selected.length >= count) break;
      if (round < list.length) {
        const candidate = list[round];
        if (!usedIds.has(candidate.id)) {
          usedIds.add(candidate.id);
          selected.push(candidate);
        }
      }
    }
    round++;
  }
  return selected;
}

export const MockTestsView: React.FC<MockTestsViewProps> = ({
  profile,
  activeExam,
  onUpdateActiveExam,
  onCompleteExam,
}) => {
  const [customTitle, setCustomTitle] = useState('CS-101 Programming Fundamentals Mock Exam');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [questionCount, setQuestionCount] = useState(10);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const finalizeExam = useCallback(
    async (examState: ActiveMockExamState) => {
      setSubmitting(true);
      try {
        const qs = examState.questionIds
          .map((id) => QUESTION_MAP.get(id))
          .filter((q): q is Question => Boolean(q));

        const evaluations: Record<string, QuestionEvaluation> = {};
        for (const q of qs) {
          evaluations[q.id] = await evaluateQuestionWithBackend(
            q,
            examState.answers[q.id],
            profile.defaultWhitespaceMode
          );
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

        qs.forEach((q) => {
          const ev = evaluations[q.id];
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
        const totalExamSeconds = examState.durationMinutes * 60;
        const elapsed = Math.max(1, totalExamSeconds - examState.remainingSeconds);

        const attempt: AssessmentAttempt = {
          id: `exam-${Date.now()}`,
          mode: 'mock_exam',
          title: examState.title,
          startedAt: new Date(examState.startedAtMs).toISOString(),
          completedAt: new Date().toISOString(),
          durationSeconds: elapsed,
          totalMarks,
          marksObtained: roundedMarks,
          percentage,
          correctCount,
          incorrectCount,
          unattemptedCount,
          questionIds: qs.map((q) => q.id),
          answers: examState.answers,
          evaluations,
          topicBreakdown: Array.from(topicAgg.values()),
        };

        setConfirmSubmitOpen(false);
        onUpdateActiveExam(null);
        onCompleteExam(attempt);
      } finally {
        setSubmitting(false);
      }
    },
    [onCompleteExam, onUpdateActiveExam, profile.defaultWhitespaceMode]
  );

  useEffect(() => {
    if (!activeExam || submitting) return;
    const interval = window.setInterval(() => {
      if (activeExam.remainingSeconds <= 1) {
        window.clearInterval(interval);
        finalizeExam({ ...activeExam, remainingSeconds: 0 });
      } else {
        onUpdateActiveExam({
          ...activeExam,
          remainingSeconds: activeExam.remainingSeconds - 1,
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeExam, finalizeExam, onUpdateActiveExam, submitting]);

  const startNewExam = (title: string, mins: number, count: number) => {
    const qs = buildBalancedExamQuestions(count);
    const initialAnswers: Record<string, StudentAnswerPayload> = {};
    qs.forEach((q) => {
      if (q.format === 'code_arrangement') initialAnswers[q.id] = { arrangedOrder: [...q.initialOrder] };
      else if (q.format === 'debug_code') initialAnswers[q.id] = { code: q.buggyCode };
      else if (q.format === 'coding_challenge') initialAnswers[q.id] = { code: q.starterCode };
    });

    onUpdateActiveExam({
      id: `mock-${Date.now()}`,
      title,
      questionIds: qs.map((q) => q.id),
      durationMinutes: mins,
      startedAtMs: Date.now(),
      remainingSeconds: mins * 60,
      currentIndex: 0,
      answers: initialAnswers,
      markedForReview: [],
    });
  };

  if (!activeExam) {
    const previewQs = buildBalancedExamQuestions(questionCount);
    const previewMarks = previewQs.reduce((sum, q) => sum + q.marks, 0);

    return (
      <div className="space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-5 space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            University Mock Examination System
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Timed multi-format assessments with question navigation, review flags, auto-save, and detailed post-exam analytics.
          </p>
        </div>

        {/* Preset Exam Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Midterm Assessment',
              desc: 'Core variables, operators, conditionals, switch, and loops.',
              mins: 25,
              count: 8,
            },
            {
              title: 'Lab Practical Exam',
              desc: 'Heavy emphasis on debugging, output tracing, and coding challenges.',
              mins: 40,
              count: 12,
            },
            {
              title: 'Comprehensive Final Mock',
              desc: 'Full 16-topic coverage across all 9 university question formats.',
              mins: 60,
              count: 18,
            },
          ].map((preset) => {
            const pMarks = buildBalancedExamQuestions(preset.count).reduce(
              (s, q) => s + q.marks,
              0
            );
            return (
              <div
                key={preset.title}
                className="arctic-card arctic-card-hover rounded-2xl border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span className="font-mono tabular-nums">{preset.mins} mins</span>
                    <span className="font-mono tabular-nums">
                      {preset.count} Qs · {pMarks} marks
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">{preset.title}</h2>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{preset.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startNewExam(preset.title, preset.mins, preset.count)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors shadow-xs"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Examination</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Custom Exam Builder */}
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#287C70] dark:text-[#75C9AE]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Custom Mock Exam Builder
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Examination Title
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Math.max(5, Math.min(120, Number(e.target.value) || 15)))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm font-mono tabular-nums text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Question Count (5–{QUESTIONS.length})
              </label>
              <input
                type="number"
                min={5}
                max={QUESTIONS.length}
                value={questionCount}
                onChange={(e) =>
                  setQuestionCount(
                    Math.max(5, Math.min(QUESTIONS.length, Number(e.target.value) || 10))
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm font-mono tabular-nums text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--border-subtle)]">
            <div className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
              Estimated Total Marks:{' '}
              <span className="text-[var(--text-primary)] font-semibold">{previewMarks}</span> · Auto-save enabled
            </div>
            <button
              type="button"
              onClick={() =>
                startNewExam(
                  customTitle.trim() || 'Custom C++ Mock Exam',
                  durationMinutes,
                  questionCount
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-sm font-medium transition-colors shadow-xs"
            >
              <Play className="w-4 h-4" />
              <span>Launch Custom Mock Exam</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Mock Exam Workspace
  const currentQId = activeExam.questionIds[activeExam.currentIndex];
  const currentQ = QUESTION_MAP.get(currentQId);
  if (!currentQ) return null;

  const isMarked = activeExam.markedForReview.includes(currentQ.id);
  const currentAnswer = activeExam.answers[currentQ.id] ?? {};
  const isLowTime = activeExam.remainingSeconds <= 300;

  const attemptedCount = activeExam.questionIds.filter((qId) => {
    const q = QUESTION_MAP.get(qId);
    return q ? isAnswerAttempted(q, activeExam.answers[qId]) : false;
  }).length;
  const unattemptedCount = activeExam.questionIds.length - attemptedCount;

  const toggleMarkForReview = () => {
    const exists = activeExam.markedForReview.includes(currentQ.id);
    const nextFlags = exists
      ? activeExam.markedForReview.filter((id) => id !== currentQ.id)
      : [...activeExam.markedForReview, currentQ.id];
    onUpdateActiveExam({ ...activeExam, markedForReview: nextFlags });
  };

  return (
    <div className="space-y-6">
      {/* Exam Header Bar */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-sm font-semibold text-[var(--text-primary)]">{activeExam.title}</div>
          <div className="text-xs text-[var(--text-muted)]">
            Answers auto-saved · Question {activeExam.currentIndex + 1} of{' '}
            {activeExam.questionIds.length}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono tabular-nums text-sm font-semibold ${
              isLowTime
                ? 'border-rose-500/60 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatDuration(activeExam.remainingSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Exam</span>
          </button>
        </div>
      </div>

      {/* Main Split: Question Workspace + Question Navigation Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 arctic-card rounded-2xl border border-[var(--border-subtle)] p-6">
          <QuestionRenderer
            question={currentQ}
            answer={currentAnswer}
            onChange={(next) =>
              onUpdateActiveExam({
                ...activeExam,
                answers: { ...activeExam.answers, [currentQ.id]: next },
              })
            }
            showFeedback={false}
            defaultWhitespaceMode={profile.defaultWhitespaceMode}
            editorFontSize={profile.editorFontSize}
          />

          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMarkForReview}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  isMarked
                    ? 'border-amber-500/70 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{isMarked ? 'Marked for Review' : 'Mark for Review'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextAnswers = { ...activeExam.answers };
                  delete nextAnswers[currentQ.id];
                  onUpdateActiveExam({ ...activeExam, answers: nextAnswers });
                }}
                className="px-3 py-2 rounded-lg text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                Clear Response
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={activeExam.currentIndex === 0}
                onClick={() =>
                  onUpdateActiveExam({
                    ...activeExam,
                    currentIndex: Math.max(0, activeExam.currentIndex - 1),
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={activeExam.currentIndex === activeExam.questionIds.length - 1}
                onClick={() =>
                  onUpdateActiveExam({
                    ...activeExam,
                    currentIndex: Math.min(
                      activeExam.questionIds.length - 1,
                      activeExam.currentIndex + 1
                    ),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] disabled:opacity-40 transition-colors"
              >
                <span>Save & Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Question Navigation Panel */}
        <aside className="lg:col-span-4 arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-5">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Question Navigation
            </h2>
            <div className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
              {attemptedCount} answered · {unattemptedCount} remaining ·{' '}
              {activeExam.markedForReview.length} flagged
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {activeExam.questionIds.map((qId, idx) => {
              const q = QUESTION_MAP.get(qId);
              const answered = q ? isAnswerAttempted(q, activeExam.answers[qId]) : false;
              const flagged = activeExam.markedForReview.includes(qId);
              const isCurr = idx === activeExam.currentIndex;

              let btnStyle =
                'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--border-strong)]';
              if (isCurr) {
                btnStyle = 'border-[#287C70] bg-[#287C70] text-white';
              } else if (flagged) {
                btnStyle =
                  'border-[#E8A78C] bg-[#E8A78C]/20 text-[#9B5436] dark:text-[#E8A78C]';
              } else if (answered) {
                btnStyle =
                  'border-[#75C9AE] bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE]';
              }

              return (
                <button
                  key={qId}
                  type="button"
                  onClick={() => onUpdateActiveExam({ ...activeExam, currentIndex: idx })}
                  className={`h-10 rounded-xl border text-xs font-mono tabular-nums font-medium transition-colors ${btnStyle}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
            <div className="flex items-center justify-between">
              <span>Answered</span>
              <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {attemptedCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Marked for Review</span>
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {activeExam.markedForReview.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Unattempted</span>
              <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                {unattemptedCount}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onUpdateActiveExam(null);
            }}
            className="w-full py-2 rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] hover:text-rose-500 hover:border-rose-500/40 transition-colors"
          >
            Abandon Examination
          </button>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Exam Submission"
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  Submit Mock Examination?
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Once submitted, all answers—including coding challenges and debugging fixes—will be graded automatically.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Total Questions</span>
                <span className="font-mono tabular-nums text-[var(--text-primary)]">
                  {activeExam.questionIds.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Attempted</span>
                <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {attemptedCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Unattempted</span>
                <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
                  {unattemptedCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Flagged for Review</span>
                <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  {activeExam.markedForReview.length}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                Return to Exam
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => finalizeExam(activeExam)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Grading Exam...' : 'Confirm & Submit'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
