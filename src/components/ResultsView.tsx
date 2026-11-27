import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { AiTutorSeed, AssessmentAttempt, TopicId, UserProfile } from '../types';
import { QUESTION_MAP } from '../data/questions';
import { TOPIC_MAP } from '../data/topics';
import { FORMAT_LABELS, formatDuration } from '../utils/evaluation';
import { QuestionRenderer } from './QuestionRenderer';

interface ResultsViewProps {
  attempt: AssessmentAttempt;
  profile: UserProfile;
  onBack: () => void;
  onPracticeTopic: (topicId: TopicId) => void;
  onLearnTopic: (topicId: TopicId) => void;
  onOpenAiTutor?: (seed: AiTutorSeed) => void;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  attempt,
  profile,
  onBack,
  onPracticeTopic,
  onLearnTopic,
  onOpenAiTutor,
}) => {
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(
    attempt.questionIds[0] ?? null
  );

  const weakTopics = attempt.topicBreakdown
    .filter((tb) => tb.maxMarks > 0 && (tb.marksEarned / tb.maxMarks) * 100 < 70)
    .sort((a, b) => a.marksEarned / a.maxMarks - b.marksEarned / b.maxMarks);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#287C70] dark:text-[#75C9AE] hover:underline mb-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] text-balance">
            {attempt.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>{attempt.mode === 'mock_exam' ? 'Mock Examination' : 'Practice Assessment'}</span>
            <span aria-hidden="true">·</span>
            <span>{new Date(attempt.completedAt).toLocaleString()}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {formatDuration(attempt.durationSeconds)}
            </span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-3xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
            {attempt.percentage}%
          </div>
          <div className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
            {attempt.marksObtained} / {attempt.totalMarks} marks obtained
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Marks Obtained</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
            {attempt.marksObtained}{' '}
            <span className="text-sm text-[var(--text-muted)]">/ {attempt.totalMarks}</span>
          </div>
        </div>
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Correct Answers</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{attempt.correctCount}</span>
          </div>
        </div>
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Incorrect Answers</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{attempt.incorrectCount}</span>
          </div>
        </div>
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Unattempted</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[var(--text-secondary)]">
            {attempt.unattemptedCount}
          </div>
        </div>
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4 col-span-2 md:col-span-1">
          <div className="text-xs text-[var(--text-muted)]">Time Taken</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-[#287C70] dark:text-[#75C9AE]">
            {formatDuration(attempt.durationSeconds)}
          </div>
        </div>
      </div>

      {/* Topic-Wise Performance + Weak Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Topic-Wise Performance
          </h2>
          <div className="space-y-3">
            {attempt.topicBreakdown.map((tb) => {
              const topic = TOPIC_MAP.get(tb.topicId);
              const pct = tb.maxMarks > 0 ? Math.round((tb.marksEarned / tb.maxMarks) * 100) : 0;
              return (
                <div key={tb.topicId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-primary)] font-medium">
                      {topic?.title ?? tb.topicId}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--text-muted)]">
                      {tb.correct}/{tb.total} correct · {tb.marksEarned}/{tb.maxMarks} marks ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pct >= 75
                          ? 'bg-emerald-500'
                          : pct >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#E8A78C] shrink-0" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Weak Areas & Revision
            </h2>
          </div>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-emerald-700 dark:text-emerald-300">
              Strong performance across every topic tested in this assessment.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[var(--text-muted)]">
                Topics scoring below 70% are prioritized below for focused study:
              </p>
              {weakTopics.map((wt) => {
                const topic = TOPIC_MAP.get(wt.topicId);
                const pct = wt.maxMarks > 0 ? Math.round((wt.marksEarned / wt.maxMarks) * 100) : 0;
                return (
                  <div
                    key={wt.topicId}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--text-primary)]">
                        {topic?.title ?? wt.topicId}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-rose-600 dark:text-rose-400">
                        {pct}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLearnTopic(wt.topicId)}
                        className="inline-flex items-center gap-1.5 text-xs text-[#287C70] dark:text-[#75C9AE] hover:underline font-medium whitespace-nowrap shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Study Guide</span>
                      </button>
                      <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onPracticeTopic(wt.topicId)}
                        className="inline-flex items-center gap-1.5 text-xs text-[#287C70] dark:text-[#75C9AE] hover:underline font-medium whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Practice</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detailed Answer Review */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Detailed Answer Review
        </h2>
        <div className="space-y-3">
          {attempt.questionIds.map((qId, idx) => {
            const q = QUESTION_MAP.get(qId);
            if (!q) return null;
            const ev = attempt.evaluations[qId];
            const ans = attempt.answers[qId] ?? {};
            const isOpen = expandedQuestionId === qId;

            return (
              <div
                key={qId}
                className="arctic-card rounded-2xl border border-[var(--border-subtle)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedQuestionId(isOpen ? null : qId)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-elevated)]/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] w-6 shrink-0">
                      Q{idx + 1}
                    </span>
                    {!ev?.attempted ? (
                      <span className="text-xs font-medium text-[var(--text-muted)] shrink-0">
                        Unattempted
                      </span>
                    ) : ev.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {q.title}
                    </span>
                    <span className="hidden sm:inline text-xs text-[var(--text-muted)] whitespace-nowrap shrink-0">
                      {FORMAT_LABELS[q.format]}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                      {ev?.marksEarned ?? 0} / {q.marks}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                    )}
                  </div>
                </button>
                {isOpen && (
                  <div className="p-5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-4">
                    <QuestionRenderer
                      question={q}
                      answer={ans}
                      onChange={() => {}}
                      showFeedback
                      evaluation={ev}
                      readOnly
                      defaultWhitespaceMode={profile.defaultWhitespaceMode}
                      editorFontSize={profile.editorFontSize}
                    />
                    {onOpenAiTutor && (
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAiTutor({
                              mode: ev?.isCorrect ? 'line_by_line' : 'wrong_answer',
                              topicTitle: TOPIC_MAP.get(q.topicId)?.title,
                              prompt: `${q.title}: ${q.prompt}`,
                              code: 'code' in q ? q.code : 'buggyCode' in q ? q.buggyCode : undefined,
                              nonce: Date.now(),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#287C70]/50 text-xs font-medium text-[#287C70] dark:text-[#75C9AE] transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Ask AI Tutor About This Question</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
