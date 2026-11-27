import React from 'react';
import { CheckCircle2, Play, Sparkles } from 'lucide-react';
import { AiTutorSeed, TopicId, UserProfile } from '../types';
import { TOPICS } from '../data/topics';
import { QUESTIONS } from '../data/questions';
import { FORMAT_LABELS } from '../utils/evaluation';
import { CodeDisplay } from './CodeDisplay';

interface LearnViewProps {
  selectedTopicId: TopicId;
  onSelectTopic: (topicId: TopicId) => void;
  learnedTopics: TopicId[];
  onToggleLearned: (topicId: TopicId) => void;
  onStartTopicPractice: (topicId: TopicId) => void;
  onOpenAiTutor?: (seed: AiTutorSeed) => void;
  profile: UserProfile;
}

export const LearnView: React.FC<LearnViewProps> = ({
  selectedTopicId,
  onSelectTopic,
  learnedTopics,
  onToggleLearned,
  onStartTopicPractice,
  onOpenAiTutor,
  profile,
}) => {
  const activeTopic = TOPICS.find((t) => t.id === selectedTopicId) ?? TOPICS[0];
  const topicQuestions = QUESTIONS.filter((q) => q.topicId === activeTopic.id);
  const isLearned = learnedTopics.includes(activeTopic.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Topic Sidebar List (16 Topics) */}
      <aside className="lg:col-span-4 arctic-card rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            C++ Curriculum (16 Topics)
          </h2>
          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
            {learnedTopics.length}/{TOPICS.length}
          </span>
        </div>
        <div className="divide-y divide-[var(--border-subtle)] max-h-[620px] overflow-y-auto">
          {TOPICS.map((topic) => {
            const active = topic.id === activeTopic.id;
            const done = learnedTopics.includes(topic.id);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onSelectTopic(topic.id)}
                className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                  active
                    ? 'bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE] font-semibold'
                    : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">
                    {topic.order}. {topic.title}
                  </div>
                </div>
                {done && (
                  <CheckCircle2 className="w-4 h-4 text-[#287C70] dark:text-[#75C9AE] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Learning Content */}
      <div className="lg:col-span-8 space-y-6">
        {/* Core Concept Card */}
        <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-1 max-w-xl">
              <div className="text-xs font-semibold text-[#287C70] dark:text-[#75C9AE]">
                Module {activeTopic.order} of {TOPICS.length}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] text-balance">
                {activeTopic.title}
              </h1>
              <p className="text-sm text-[var(--text-muted)]">{activeTopic.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleLearned(activeTopic.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isLearned
                    ? 'border-[#75C9AE] bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isLearned ? 'Reviewed' : 'Mark Reviewed'}</span>
              </button>
              {onOpenAiTutor && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenAiTutor({
                      mode: 'concept',
                      topicTitle: activeTopic.title,
                      prompt: `Explain ${activeTopic.title} with common mistakes and memory tips.`,
                      code: activeTopic.exampleCode,
                      nonce: Date.now(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] text-xs font-medium text-[#287C70] dark:text-[#75C9AE] transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E8A78C]" />
                  <span>Ask AI</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartTopicPractice(activeTopic.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Practice Topic</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Underlying Concept</h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {activeTopic.keyConcept}
            </p>
          </div>

          <div className="space-y-2">
            <CodeDisplay
              title={`${activeTopic.title} — Reference Example`}
              code={activeTopic.exampleCode}
              fontSize={profile.editorFontSize}
            />
            <p className="text-xs text-[var(--text-muted)]">Note: {activeTopic.exampleNote}</p>
          </div>
        </div>

        {/* Worked Walkthroughs for Every Question in This Topic */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Guided Question Walkthroughs ({topicQuestions.length})
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Dry-run tables, bug diagnostics & solutions
            </span>
          </div>

          {topicQuestions.map((q) => (
            <div
              key={q.id}
              className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="space-y-0.5">
                  <div className="text-xs text-[var(--text-muted)]">
                    {FORMAT_LABELS[q.format]} · {q.difficulty}
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">{q.title}</h3>
                </div>
                <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                  {q.marks} marks
                </span>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">{q.prompt}</p>

              {/* Output prediction / guess output: Dry-run table */}
              {(q.format === 'predict_output' || q.format === 'guess_output') && (
                <div className="space-y-4">
                  <CodeDisplay code={q.code} fontSize={profile.editorFontSize} />
                  <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden">
                    <div className="px-4 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-between">
                      <span>Statement-by-Statement Dry-Run Table</span>
                      <span className="font-mono text-[#287C70] dark:text-[#75C9AE]">
                        Output: {JSON.stringify(q.expectedOutput)}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] bg-[var(--bg-canvas)]">
                            <th className="py-2 px-3 font-medium">Step</th>
                            <th className="py-2 px-3 font-medium">Line</th>
                            <th className="py-2 px-3 font-medium">Statement</th>
                            <th className="py-2 px-3 font-medium">Variables</th>
                            <th className="py-2 px-3 font-medium">Output</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {q.dryRunSteps.map((row) => (
                            <tr key={row.step}>
                              <td className="py-2 px-3 font-mono tabular-nums text-[var(--text-muted)]">{row.step}</td>
                              <td className="py-2 px-3 font-mono tabular-nums text-[var(--text-muted)]">{row.line}</td>
                              <td className="py-2 px-3 font-mono text-[var(--text-primary)]">{row.statement}</td>
                              <td className="py-2 px-3 font-mono text-[#287C70] dark:text-[#75C9AE]">{row.variables}</td>
                              <td className="py-2 px-3 font-mono text-emerald-600 dark:text-emerald-300">{row.output || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Debugging: Highlight incorrect line, explain why it fails, show corrected code */}
              {q.format === 'debug_code' && (
                <div className="space-y-4">
                  <CodeDisplay
                    title={`Buggy Program (Fault on Line ${q.bugLineNumber})`}
                    code={q.buggyCode}
                    highlightLine={q.bugLineNumber}
                    fontSize={profile.editorFontSize}
                  />
                  <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-200">
                    <strong className="text-rose-800 dark:text-rose-300">Why it fails:</strong> {q.bugSummary}
                  </div>
                  <CodeDisplay
                    title="Corrected C++ Code"
                    code={q.correctedCode}
                    fontSize={profile.editorFontSize}
                  />
                </div>
              )}

              {q.format === 'find_error' && (
                <div className="space-y-4">
                  <CodeDisplay
                    title={`Program with ${q.errorType} on Line ${q.errorLineNumber}`}
                    code={q.buggyCode}
                    highlightLine={q.errorLineNumber}
                    fontSize={profile.editorFontSize}
                  />
                  <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-200">
                    <strong className="text-rose-800 dark:text-rose-300">Fault Diagnosis:</strong>{' '}
                    {q.errorOptions[q.correctErrorOptionIndex]}
                  </div>
                </div>
              )}

              {/* Conceptual / MCQ / TrueFalse / FillBlanks / Arrangement / Coding */}
              {q.format === 'mcq' && (
                <div className="space-y-3">
                  {q.code && <CodeDisplay code={q.code} fontSize={profile.editorFontSize} />}
                  <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                    <strong>Correct Answer:</strong> {q.options[q.correctIndex]}
                  </div>
                </div>
              )}

              {q.format === 'true_false' && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)]">
                    {q.statement}
                  </div>
                  <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                    <strong>Verdict ({q.correctAnswer ? 'True' : 'False'}):</strong> {q.modelJustification}
                  </div>
                </div>
              )}

              {q.format === 'fill_blanks' && (
                <div className="space-y-2">
                  <CodeDisplay code={q.codeTemplate} fontSize={profile.editorFontSize} />
                  <div className="text-xs text-[var(--text-secondary)]">
                    Answers:{' '}
                    {q.blanks.map((b, i) => (
                      <span key={b.id} className="font-mono text-emerald-700 dark:text-emerald-300 mr-3">
                        [{i}: {b.acceptedAnswers[0]}]
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {q.format === 'code_arrangement' && (
                <CodeDisplay
                  title="Correct Statement Order"
                  code={q.orderedLines.join('\n')}
                  fontSize={profile.editorFontSize}
                />
              )}

              {q.format === 'coding_challenge' && (
                <CodeDisplay
                  title="Reference C++ Solution"
                  code={q.referenceSolution}
                  fontSize={profile.editorFontSize}
                />
              )}

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)]">Explanation:</strong> {q.explanation}
              </div>

              {q.conceptExample && (
                <CodeDisplay
                  title="Small Example"
                  code={q.conceptExample}
                  fontSize={profile.editorFontSize}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
