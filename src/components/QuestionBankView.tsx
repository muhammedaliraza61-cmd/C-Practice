import React, { useMemo, useState } from 'react';
import { Eye, Play, Search, X } from 'lucide-react';
import {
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
} from '../utils/evaluation';
import { QuestionRenderer } from './QuestionRenderer';

interface QuestionBankViewProps {
  profile: UserProfile;
  onLaunchFilteredPractice: (questions: Question[], title: string) => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  profile,
  onLaunchFilteredPractice,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'All'>('All');
  const [formatFilter, setFormatFilter] = useState<QuestionFormat | 'all'>('all');

  const [inspectQuestion, setInspectQuestion] = useState<Question | null>(null);
  const [inspectAnswer, setInspectAnswer] = useState<StudentAnswerPayload>({});
  const [inspectEval, setInspectEval] = useState<QuestionEvaluation | undefined>(undefined);
  const [inspectShowFeedback, setInspectShowFeedback] = useState(false);
  const [inspectBusy, setInspectBusy] = useState(false);

  const filtered = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return QUESTIONS.filter((q) => {
      if (topicFilter !== 'all' && q.topicId !== topicFilter) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      if (formatFilter !== 'all' && q.format !== formatFilter) return false;
      if (qLower) {
        const topicName = TOPIC_MAP.get(q.topicId)?.title.toLowerCase() ?? '';
        const match =
          q.title.toLowerCase().includes(qLower) ||
          q.prompt.toLowerCase().includes(qLower) ||
          topicName.includes(qLower);
        if (!match) return false;
      }
      return true;
    });
  }, [searchQuery, topicFilter, difficultyFilter, formatFilter]);

  const openInspector = (q: Question) => {
    setInspectQuestion(q);
    setInspectAnswer(
      q.format === 'code_arrangement'
        ? { arrangedOrder: [...q.initialOrder] }
        : q.format === 'debug_code'
        ? { code: q.buggyCode }
        : q.format === 'coding_challenge'
        ? { code: q.starterCode }
        : {}
    );
    setInspectEval(undefined);
    setInspectShowFeedback(false);
  };

  const handleInspectCheck = async () => {
    if (!inspectQuestion) return;
    setInspectBusy(true);
    try {
      const ev = await evaluateQuestionWithBackend(
        inspectQuestion,
        inspectAnswer,
        profile.defaultWhitespaceMode
      );
      setInspectEval(ev);
      setInspectShowFeedback(true);
    } finally {
      setInspectBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Question Bank</h1>
          <p className="text-sm text-[var(--text-muted)]">
            {QUESTIONS.length} curated C++ questions across 16 Programming Fundamentals topics and 9 interactive formats.
          </p>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => {
            const label =
              topicFilter === 'all'
                ? 'Filtered Question Bank Practice'
                : `${TOPIC_MAP.get(topicFilter)?.title ?? 'Topic'} Practice`;
            onLaunchFilteredPractice(filtered.slice(0, 12), label);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-40 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Practice Filtered ({Math.min(filtered.length, 12)})</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions or topics..."
            aria-label="Search questions"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#287C70]"
          />
        </div>

        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value as TopicId | 'all')}
          aria-label="Filter by topic"
          className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
        >
          <option value="all">All 16 Topics</option>
          {TOPICS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.order}. {t.title}
            </option>
          ))}
        </select>

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'All')}
          aria-label="Filter by difficulty"
          className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
        >
          <option value="All">All Difficulties</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>

        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value as QuestionFormat | 'all')}
          aria-label="Filter by format"
          className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
        >
          <option value="all">All 9 Question Formats</option>
          {(Object.keys(FORMAT_LABELS) as QuestionFormat[]).map((fmt) => (
            <option key={fmt} value={fmt}>
              {FORMAT_LABELS[fmt]}
            </option>
          ))}
        </select>
      </div>

      {/* Results Table */}
      <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm text-[var(--text-secondary)] font-medium">
              No matching questions found.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTopicFilter('all');
                setDifficultyFilter('All');
                setFormatFilter('all');
              }}
              className="text-xs text-[#287C70] dark:text-[#75C9AE] hover:underline font-medium"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)]">
                  <th className="py-3 px-5 font-medium">Question</th>
                  <th className="py-3 px-3 font-medium">Topic</th>
                  <th className="py-3 px-3 font-medium">Format</th>
                  <th className="py-3 px-3 font-medium">Difficulty</th>
                  <th className="py-3 px-3 font-medium text-right">Marks</th>
                  <th className="py-3 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((q) => (
                  <tr key={q.id} className="hover:bg-[var(--bg-elevated)]/60 transition-colors">
                    <td className="py-3 px-5">
                      <div className="font-medium text-[var(--text-primary)] text-xs sm:text-sm">
                        {q.title}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] line-clamp-1 max-w-md">
                        {q.prompt}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                      {TOPIC_MAP.get(q.topicId)?.title}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#287C70] dark:text-[#75C9AE] font-medium whitespace-nowrap">
                      {FORMAT_LABELS[q.format]}
                    </td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          q.difficulty === 'Beginner'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : q.difficulty === 'Intermediate'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {q.difficulty}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[var(--text-secondary)]">
                      {q.marks}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openInspector(q)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#287C70] dark:text-[#75C9AE] hover:underline whitespace-nowrap shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Solve</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Interactive Single-Question Solve Modal */}
      {inspectQuestion && (
        <div
          className="fixed inset-0 z-50 bg-[#243B36]/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={inspectQuestion.title}
        >
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="sticky top-0 z-10 px-6 py-4 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                Interactive Question Drill
              </span>
              <button
                type="button"
                onClick={() => setInspectQuestion(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <QuestionRenderer
                question={inspectQuestion}
                answer={inspectAnswer}
                onChange={setInspectAnswer}
                showFeedback={inspectShowFeedback}
                evaluation={inspectEval}
                defaultWhitespaceMode={profile.defaultWhitespaceMode}
                editorFontSize={profile.editorFontSize}
                onAsyncEvaluationUpdate={(ev) => {
                  setInspectEval(ev);
                  setInspectShowFeedback(true);
                }}
              />

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setInspectQuestion(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={inspectBusy}
                  onClick={handleInspectCheck}
                  className="px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors"
                >
                  {inspectBusy ? 'Checking...' : 'Check Answer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
