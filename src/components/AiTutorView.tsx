import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bug,
  CheckCircle2,
  Code2,
  HelpCircle,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  AiTutorSeed,
  AssessmentAttempt,
  DifficultyLevel,
  UserProfile,
} from '../types';
import { TOPICS } from '../data/topics';
import { QUESTION_MAP } from '../data/questions';
import { CodeDisplay } from './CodeDisplay';
import { CodeEditor } from './CodeEditor';

interface AiTutorViewProps {
  profile: UserProfile;
  attempts: AssessmentAttempt[];
  seed: AiTutorSeed | null;
}

type ActiveTab = 'concept' | 'line_by_line' | 'error' | 'generate' | 'hint' | 'wrong_answer';

interface GeneratedMcq {
  title: string;
  prompt: string;
  code: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export const AiTutorView: React.FC<AiTutorViewProps> = ({
  profile,
  attempts,
  seed,
}) => {
  const [mode, setMode] = useState<ActiveTab>('concept');
  const [topicTitle, setTopicTitle] = useState<string>(TOPICS[0].title);
  const [prompt, setPrompt] = useState<string>(
    'How does integer division differ from floating-point division in C++?'
  );
  const [code, setCode] = useState<string>(
    `#include <iostream>\nusing namespace std;\n\nint main() {\n    int a = 5, b = 2;\n    cout << a / b << endl;\n    return 0;\n}`
  );
  const [errorText, setErrorText] = useState<string>('');
  const [studentAnswer, setStudentAnswer] = useState<string>('');
  const [expectedAnswer, setExpectedAnswer] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Practice Question Generator state
  const [genDifficulty, setGenDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [generatedQ, setGeneratedQ] = useState<GeneratedMcq | null>(null);
  const [genSelectedOpt, setGenSelectedOpt] = useState<number | null>(null);
  const [genShowHint, setGenShowHint] = useState(false);
  const [genChecked, setGenChecked] = useState(false);

  // Recent incorrect questions from real history
  const missedItems = attempts.flatMap((att) =>
    att.questionIds
      .filter((qId) => att.evaluations[qId]?.attempted && !att.evaluations[qId]?.isCorrect)
      .map((qId) => ({
        attemptTitle: att.title,
        question: QUESTION_MAP.get(qId),
        answer: att.answers[qId],
      }))
      .filter((item) => Boolean(item.question))
  );

  useEffect(() => {
    if (!seed) return;
    setMode(seed.mode);
    if (seed.code !== undefined) setCode(seed.code);
    if (seed.error !== undefined) setErrorText(seed.error);
    if (seed.topicTitle) setTopicTitle(seed.topicTitle);
    if (seed.prompt) setPrompt(seed.prompt);
    setReply(null);
    setErrorMsg(null);
  }, [seed]);

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setReply(null);

    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: mode === 'generate' ? 'concept' : mode,
          prompt,
          code: ['line_by_line', 'error', 'hint', 'wrong_answer'].includes(mode) ? code : undefined,
          errorText: mode === 'error' ? errorText : undefined,
          topicTitle,
          studentAnswer: mode === 'wrong_answer' ? studentAnswer : undefined,
          expectedAnswer: mode === 'wrong_answer' ? expectedAnswer : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'AI Assistant could not process this request.');
        return;
      }
      setReply(data.reply);
    } catch {
      setErrorMsg('Network error while connecting to the AI Programming Assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQuestion = async () => {
    setLoading(true);
    setErrorMsg(null);
    setGeneratedQ(null);
    setGenSelectedOpt(null);
    setGenShowHint(false);
    setGenChecked(false);

    try {
      const res = await fetch('/api/ai/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicTitle, difficulty: genDifficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate a practice question.');
        return;
      }
      setGeneratedQ(data.question);
    } catch {
      setErrorMsg('Network error while generating practice question.');
    } finally {
      setLoading(false);
    }
  };

  const TABS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'concept', label: 'Explain Concept', icon: BookOpen },
    { id: 'line_by_line', label: 'Line-by-Line Code', icon: Code2 },
    { id: 'error', label: 'Understand Error', icon: Bug },
    { id: 'generate', label: 'Generate Question', icon: Sparkles },
    { id: 'hint', label: 'Get a Hint', icon: Lightbulb },
    { id: 'wrong_answer', label: 'Explain Mistake', icon: HelpCircle },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5 space-y-1">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          AI Programming Assistant
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Get clear C++ concept explanations, line-by-line code traces, compiler error help, hints, and custom practice drills.
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setErrorMsg(null);
                setReply(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#287C70] bg-[#287C70] text-white shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {mode === 'generate' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Practice Question Generator
            </h2>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                C++ Topic
              </label>
              <select
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              >
                {TOPICS.map((t) => (
                  <option key={t.id} value={t.title}>
                    {t.order}. {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Difficulty
              </label>
              <select
                value={genDifficulty}
                onChange={(e) => setGenDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateQuestion}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors shadow-xs"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? 'Generating Question...' : 'Generate Practice Question'}</span>
            </button>
          </div>

          <div className="lg:col-span-7 arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4">
            {errorMsg && (
              <div className="p-3.5 rounded-xl border border-rose-500/50 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {!generatedQ && !loading && !errorMsg && (
              <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                Choose a topic and difficulty on the left to generate a new C++ practice question.
              </div>
            )}

            {loading && (
              <div className="py-12 text-center text-sm text-[var(--text-muted)] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#287C70] dark:text-[#75C9AE]" />
                <span>Authoring C++ question...</span>
              </div>
            )}

            {generatedQ && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#287C70] dark:text-[#75C9AE] font-semibold">
                    {topicTitle} · {genDifficulty}
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                    {generatedQ.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)]">{generatedQ.prompt}</p>
                </div>

                {generatedQ.code && generatedQ.code.trim() && (
                  <CodeDisplay code={generatedQ.code} fontSize={profile.editorFontSize} />
                )}

                <div className="space-y-2">
                  {generatedQ.options.map((opt, idx) => {
                    const selected = genSelectedOpt === idx;
                    const isCorrect = generatedQ.correctIndex === idx;
                    let cls =
                      'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]';
                    if (selected && !genChecked) {
                      cls = 'border-[#287C70] bg-[var(--bg-mint-soft)]';
                    } else if (genChecked) {
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/15';
                      else if (selected && !isCorrect) cls = 'border-rose-500 bg-rose-500/15';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setGenSelectedOpt(idx)}
                        className={`w-full text-left px-4 py-3 rounded-lg border text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${cls}`}
                      >
                        <span>
                          <strong className="font-mono mr-2">{String.fromCharCode(65 + idx)}.</strong>
                          {opt}
                        </span>
                        {genChecked && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setGenShowHint((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-500 hover:text-amber-400"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>{genShowHint ? 'Hide Hint' : 'Show Hint'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={genSelectedOpt === null}
                    onClick={() => setGenChecked(true)}
                    className="px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-40 text-white text-xs font-medium"
                  >
                    Check Answer
                  </button>
                </div>

                {genShowHint && (
                  <div className="p-3 rounded-xl border border-[#E8A78C]/60 bg-[#E8A78C]/15 text-xs text-[var(--text-primary)]">
                    <strong>Hint:</strong> {generatedQ.hint}
                  </div>
                )}

                {genChecked && (
                  <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] space-y-1">
                    <strong className="text-[var(--text-primary)] block">Explanation</strong>
                    <p>{generatedQ.explanation}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Input Form */}
          <form
            onSubmit={handleAskTutor}
            className="lg:col-span-6 arctic-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4"
          >
            {mode === 'wrong_answer' && missedItems.length > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Load from Recent Incorrect Quiz Question
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const q = QUESTION_MAP.get(e.target.value);
                    if (!q) return;
                    setPrompt(`${q.title}: ${q.prompt}`);
                    if ('code' in q && q.code) setCode(q.code);
                    else if ('buggyCode' in q) setCode(q.buggyCode);
                    if (q.format === 'mcq') setExpectedAnswer(q.options[q.correctIndex]);
                    else if (q.format === 'predict_output' || q.format === 'guess_output') {
                      setExpectedAnswer(q.expectedOutput);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)]"
                >
                  <option value="">Select a missed question...</option>
                  {missedItems.slice(0, 12).map((item, i) => (
                    <option key={`${item.question!.id}-${i}`} value={item.question!.id}>
                      {item.question!.title} ({item.attemptTitle})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Topic Context
              </label>
              <select
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)]"
              >
                {TOPICS.map((t) => (
                  <option key={t.id} value={t.title}>
                    {t.order}. {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                {mode === 'concept'
                  ? 'What C++ concept would you like explained?'
                  : mode === 'line_by_line'
                  ? 'Focus question (optional)'
                  : mode === 'error'
                  ? 'What were you trying to achieve?'
                  : mode === 'hint'
                  ? 'Describe where you are stuck'
                  : 'Question or Problem Statement'}
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask a question about C++ syntax, logic, loops, pointers, or arrays..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#287C70]"
              />
            </div>

            {['line_by_line', 'error', 'hint', 'wrong_answer'].includes(mode) && (
              <CodeEditor
                label="C++ Code Snippet"
                value={code}
                onChange={setCode}
                fontSize={profile.editorFontSize}
                minHeight={180}
              />
            )}

            {mode === 'error' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Compiler / Runtime Error Message
                </label>
                <input
                  type="text"
                  value={errorText}
                  onChange={(e) => setErrorText(e.target.value)}
                  placeholder="e.g., Line 7: Expected ';' after statement"
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs font-mono text-[var(--text-primary)]"
                />
              </div>
            )}

            {mode === 'wrong_answer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Your Answer
                  </label>
                  <input
                    type="text"
                    value={studentAnswer}
                    onChange={(e) => setStudentAnswer(e.target.value)}
                    placeholder="What you submitted"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Expected Answer (optional)
                  </label>
                  <input
                    type="text"
                    value={expectedAnswer}
                    onChange={(e) => setExpectedAnswer(e.target.value)}
                    placeholder="Correct answer"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors shadow-xs"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{loading ? 'Analyzing...' : 'Ask AI Programming Assistant'}</span>
            </button>
          </form>

          {/* Response Panel */}
          <div className="lg:col-span-6 arctic-card rounded-2xl border border-[var(--border-subtle)] p-6 space-y-4 min-h-[360px]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                Tutor Response
              </span>
              <span className="text-xs text-[var(--text-muted)]">C++ Fundamentals Assistant</span>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl border border-rose-500/50 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {loading && (
              <div className="py-16 text-center text-sm text-[var(--text-muted)] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#287C70] dark:text-[#75C9AE]" />
                <span>Preparing step-by-step explanation...</span>
              </div>
            )}

            {!loading && !reply && !errorMsg && (
              <div className="py-16 text-center text-sm text-[var(--text-muted)]">
                Submit a concept question, code snippet, or error on the left to receive a guided explanation.
              </div>
            )}

            {reply && (
              <div className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                {reply}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
