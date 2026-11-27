import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import {
  Question,
  QuestionEvaluation,
  StudentAnswerPayload,
  WhitespaceMode,
} from '../types';
import { TOPIC_MAP } from '../data/topics';
import { FORMAT_LABELS } from '../utils/evaluation';
import { CodeDisplay } from './CodeDisplay';
import { CodeEditor } from './CodeEditor';

interface QuestionRendererProps {
  question: Question;
  answer: StudentAnswerPayload;
  onChange: (next: StudentAnswerPayload) => void;
  showFeedback?: boolean;
  evaluation?: QuestionEvaluation;
  defaultWhitespaceMode?: WhitespaceMode;
  editorFontSize?: 'sm' | 'md' | 'lg';
  readOnly?: boolean;
  onAsyncEvaluationUpdate?: (evalResult: QuestionEvaluation) => void;
}

export const QuestionRenderer: React.FC<QuestionRendererProps> = ({
  question,
  answer,
  onChange,
  showFeedback = false,
  evaluation,
  defaultWhitespaceMode = 'trim',
  editorFontSize = 'md',
  readOnly = false,
  onAsyncEvaluationUpdate,
}) => {
  const topic = TOPIC_MAP.get(question.topicId);
  const [runningSandbox, setRunningSandbox] = useState(false);
  const [sandboxError, setSandboxError] = useState<string | null>(null);
  const [customStdin, setCustomStdin] = useState(
    question.format === 'coding_challenge' ? question.sampleInput : ''
  );
  const [customOutput, setCustomOutput] = useState<{
    compiled: boolean;
    stdout: string;
    compileError?: string;
    runtimeError?: string;
    stepsExecuted?: number;
  } | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const handleRunBackendEval = async (mode: 'sample' | 'submit' | 'custom') => {
    setRunningSandbox(true);
    setSandboxError(null);
    if (mode !== 'custom') setCustomOutput(null);

    try {
      if (question.format === 'coding_challenge') {
        const currentCode = answer.code ?? question.starterCode;
        const res = await fetch('/api/evaluate-cpp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionId: question.id,
            code: currentCode,
            mode,
            customStdin: mode === 'custom' ? customStdin : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSandboxError(data.error || 'Failed to execute code.');
          return;
        }
        if (mode === 'custom') {
          setCustomOutput({
            compiled: data.compiled,
            stdout: data.stdout ?? '',
            compileError: data.compileError,
            runtimeError: data.runtimeError,
            stepsExecuted: data.stepsExecuted,
          });
        } else {
          const totalCount: number = data.totalCount || 1;
          const passedCount: number = data.passedCount || 0;
          const marksEarned =
            Math.round((question.marks * (passedCount / totalCount)) * 100) / 100;
          onAsyncEvaluationUpdate?.({
            questionId: question.id,
            attempted: true,
            isCorrect: Boolean(data.allPassed),
            marksEarned,
            maxMarks: question.marks,
            compileError: data.compileError,
            testCaseResults: data.results,
          });
        }
      } else if (question.format === 'debug_code') {
        const currentCode = answer.code ?? question.buggyCode;
        const res = await fetch('/api/evaluate-debug', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionId: question.id,
            code: currentCode,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSandboxError(data.error || 'Failed to verify debugged code.');
          return;
        }
        const totalCount: number = data.totalCount || 1;
        const passedCount: number = data.passedCount || 0;
        const marksEarned =
          Math.round((question.marks * (passedCount / totalCount)) * 100) / 100;
        onAsyncEvaluationUpdate?.({
          questionId: question.id,
          attempted: true,
          isCorrect: Boolean(data.allPassed),
          marksEarned,
          maxMarks: question.marks,
          compileError: data.compileError,
          testCaseResults: data.results,
        });
      }
    } catch {
      setSandboxError('Network error while contacting C++ execution service.');
    } finally {
      setRunningSandbox(false);
    }
  };

  // Helper for Fill in the Blanks template parsing
  const renderFillBlanks = () => {
    if (question.format !== 'fill_blanks') return null;
    const values = answer.blankValues ?? question.blanks.map(() => '');
    const parts = question.codeTemplate.split(/(___\d+___)/g);

    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[var(--code-border)] bg-[var(--code-bg)] p-4 overflow-x-auto font-mono text-[13px] leading-7 text-[#E9F5F2] whitespace-pre">
          {parts.map((part, idx) => {
            const match = /^___(\d+)___$/.exec(part);
            if (!match) {
              return <span key={idx}>{part}</span>;
            }
            const blankIdx = Number(match[1]);
            const blankSpec = question.blanks[blankIdx];
            const isBlankCorrect = evaluation?.blankResults?.[blankIdx];
            const val = values[blankIdx] ?? '';

            let borderStyle = 'border-[#75C9AE]/55 bg-[#1B332E] text-[#E9F5F2]';
            if (showFeedback && evaluation) {
              borderStyle = isBlankCorrect
                ? 'border-emerald-500/80 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/80 bg-rose-500/15 text-rose-200';
            }

            return (
              <span key={idx} className="inline-flex items-center align-baseline mx-1">
                <input
                  type="text"
                  value={val}
                  disabled={readOnly}
                  placeholder={blankSpec?.hint || `blank ${blankIdx + 1}`}
                  aria-label={`Blank ${blankIdx + 1}: ${blankSpec?.hint ?? ''}`}
                  onChange={(e) => {
                    const nextVals = [...values];
                    while (nextVals.length < question.blanks.length) nextVals.push('');
                    nextVals[blankIdx] = e.target.value;
                    onChange({ ...answer, blankValues: nextVals });
                  }}
                  style={{ width: `${Math.max(10, Math.min(24, (val.length || blankSpec?.hint.length || 8) + 3))}ch` }}
                  className={`px-2 py-0.5 rounded border font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#75C9AE] transition-colors ${borderStyle}`}
                />
              </span>
            );
          })}
        </div>

        {showFeedback && evaluation && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Blank Verification</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {question.blanks.map((b, i) => {
                const ok = evaluation.blankResults?.[i];
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between px-3 py-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
                  >
                    <span className="text-[var(--text-muted)]">
                      Blank {i + 1} ({b.hint})
                    </span>
                    <span className={`font-mono ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {ok ? 'Correct' : `Expected: ${b.acceptedAnswers[0]}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Helper for Code Arrangement
  const renderCodeArrangement = () => {
    if (question.format !== 'code_arrangement') return null;
    const currentOrder =
      answer.arrangedOrder && answer.arrangedOrder.length === question.orderedLines.length
        ? answer.arrangedOrder
        : question.initialOrder;

    const moveItem = (fromIdx: number, toIdx: number) => {
      if (readOnly || toIdx < 0 || toIdx >= currentOrder.length) return;
      const next = [...currentOrder];
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      onChange({ ...answer, arrangedOrder: next });
    };

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">
            Drag lines or use the arrow buttons to arrange statements in top-to-bottom execution order.
          </span>
          {!readOnly && (
            <button
              type="button"
              onClick={() => onChange({ ...answer, arrangedOrder: [...question.initialOrder] })}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2.5 py-1 rounded border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Shuffle Reset</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {currentOrder.map((lineIdx, pos) => {
            const lineText = question.orderedLines[lineIdx];
            const isLineInRightSpot = showFeedback && lineText === question.orderedLines[pos];
            return (
              <div
                key={`${lineIdx}-${pos}`}
                draggable={!readOnly}
                onDragStart={() => setDragIndex(pos)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== pos) {
                    moveItem(dragIndex, pos);
                  }
                  setDragIndex(null);
                }}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border transition-colors ${
                  showFeedback
                    ? isLineInRightSpot
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-rose-500/50 bg-rose-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[#287C70]/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] w-5 shrink-0">
                    {pos + 1}.
                  </span>
                  <code className="text-[13px] font-mono text-[var(--text-primary)] whitespace-pre overflow-x-auto">
                    {lineText}
                  </code>
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={pos === 0}
                      onClick={() => moveItem(pos, pos - 1)}
                      aria-label={`Move line ${pos + 1} up`}
                      className="p-1.5 rounded border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-30 transition-colors"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={pos === currentOrder.length - 1}
                      onClick={() => moveItem(pos, pos + 1)}
                      aria-label={`Move line ${pos + 1} down`}
                      className="p-1.5 rounded border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-30 transition-colors"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {showFeedback && evaluation && !evaluation.isCorrect && (
          <div className="mt-4">
            <CodeDisplay
              title="Correct Program Order"
              code={question.orderedLines.join('\n')}
              fontSize={editorFontSize}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Question Metadata Header — Zero-pill clean typography */}
      <div className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="text-[#287C70] dark:text-[#75C9AE] font-medium">
              {topic?.title ?? question.topicId}
            </span>
            <span aria-hidden="true">·</span>
            <span>{FORMAT_LABELS[question.format]}</span>
            <span aria-hidden="true">·</span>
            <span>{question.difficulty}</span>
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
            {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
          </span>
        </div>

        <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)] text-balance">
          {question.title}
        </h2>
        <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
          {question.prompt}
        </p>
      </div>

      {/* Format A: Multiple Choice */}
      {question.format === 'mcq' && (
        <div className="space-y-4">
          {question.code && (
            <CodeDisplay code={question.code} fontSize={editorFontSize} />
          )}
          <div className="space-y-2.5" role="radiogroup" aria-label={question.title}>
            {question.options.map((opt, idx) => {
              const selected = answer.mcqIndex === idx;
              const isCorrectOpt = idx === question.correctIndex;
              let cardClass =
                'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[#287C70]/50 text-[var(--text-primary)]';
              if (selected && !showFeedback) {
                cardClass = 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[var(--text-primary)]';
              } else if (showFeedback) {
                if (isCorrectOpt) {
                  cardClass = 'border-emerald-500/70 bg-emerald-500/10 text-emerald-800 dark:text-emerald-100';
                } else if (selected && !isCorrectOpt) {
                  cardClass = 'border-rose-500/70 bg-rose-500/10 text-rose-800 dark:text-rose-100';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={readOnly}
                  onClick={() => onChange({ ...answer, mcqIndex: idx })}
                  role="radio"
                  aria-checked={selected}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70] ${cardClass}`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg border text-xs font-mono flex items-center justify-center shrink-0 mt-0.5 ${
                      selected
                        ? 'border-[#287C70] bg-[#287C70] text-white'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <div className="flex-1 space-y-1">
                    <span className="text-sm font-medium block">{opt}</span>
                    {showFeedback && (
                      <span className="text-xs text-[var(--text-muted)] block">
                        {question.optionExplanations[idx]}
                      </span>
                    )}
                  </div>
                  {showFeedback && isCorrectOpt && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                  )}
                  {showFeedback && selected && !isCorrectOpt && (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-1" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Format B: True / False with Justification */}
      {question.format === 'true_false' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-sm text-[var(--text-primary)] leading-relaxed">
            {question.statement}
          </div>
          {question.code && (
            <CodeDisplay code={question.code} fontSize={editorFontSize} />
          )}

          <div className="grid grid-cols-2 gap-3">
            {[true, false].map((val) => {
              const selected = answer.tfChoice === val;
              const isCorrectVal = question.correctAnswer === val;
              let btnStyle =
                'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[#287C70]/50';
              if (selected && !showFeedback) {
                btnStyle = 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[#287C70] dark:text-[#75C9AE]';
              } else if (showFeedback) {
                if (isCorrectVal)
                  btnStyle = 'border-emerald-500/70 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
                else if (selected && !isCorrectVal)
                  btnStyle = 'border-rose-500/70 bg-rose-500/10 text-rose-800 dark:text-rose-200';
              }
              return (
                <button
                  key={String(val)}
                  type="button"
                  disabled={readOnly}
                  onClick={() => onChange({ ...answer, tfChoice: val })}
                  className={`py-3 px-4 rounded-xl border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287C70] ${btnStyle}`}
                >
                  {val ? 'True' : 'False'}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Justification (required — evaluated separately from your True/False choice)
            </label>
            <textarea
              rows={3}
              disabled={readOnly}
              value={answer.tfJustification ?? ''}
              onChange={(e) => onChange({ ...answer, tfJustification: e.target.value })}
              placeholder="Explain why the statement is true or false using C++ rules..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#287C70] focus:ring-1 focus:ring-[#287C70]/40"
            />
            {!showFeedback &&
              typeof answer.tfChoice === 'boolean' &&
              !(answer.tfJustification ?? '').trim() && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Please enter a short justification for full marks.
                </p>
              )}
          </div>

          {showFeedback && evaluation && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span className={evaluation.tfSelectionCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                  Selection: {evaluation.tfSelectionCorrect ? 'Correct' : 'Incorrect'}
                </span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                <span className="text-[var(--text-secondary)]">
                  Justification Score: {Math.round((evaluation.tfJustificationScore ?? 0) * 100)}%
                </span>
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)]">Model Reasoning:</strong>{' '}
                {question.modelJustification}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Format C & E: Predict the Output & Guess the Output */}
      {(question.format === 'predict_output' || question.format === 'guess_output') && (
        <div className="space-y-4">
          <CodeDisplay code={question.code} fontSize={editorFontSize} />

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Predicted Standard Output (multiline supported)
              </label>
              <div className="flex items-center gap-1 p-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                {(
                  [
                    ['trim', 'Trim Trailing'],
                    ['exact', 'Exact Match'],
                    ['ignore_whitespace', 'Ignore Spaces'],
                  ] as [WhitespaceMode, string][]
                ).map(([mode, label]) => {
                  const active = (answer.whitespaceMode ?? defaultWhitespaceMode) === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={readOnly}
                      onClick={() => onChange({ ...answer, whitespaceMode: mode })}
                      className={`px-2 py-1 text-[11px] rounded transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#287C70] text-white'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <textarea
              rows={3}
              disabled={readOnly}
              value={answer.textOutput ?? ''}
              onChange={(e) => onChange({ ...answer, textOutput: e.target.value })}
              placeholder="Type exact output here (press Enter for multiple lines)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#287C70]"
            />
          </div>

          {showFeedback && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                  <div className="text-xs text-[var(--text-muted)] mb-1.5">Your Output</div>
                  <pre className="font-mono text-xs text-[var(--text-primary)] whitespace-pre-wrap">
                    {answer.textOutput?.trim() ? answer.textOutput : '(empty)'}
                  </pre>
                </div>
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                  <div className="text-xs text-emerald-700 dark:text-emerald-400 mb-1.5">
                    Expected Output
                  </div>
                  <pre className="font-mono text-xs text-emerald-800 dark:text-emerald-200 whitespace-pre-wrap">
                    {question.expectedOutput}
                  </pre>
                </div>
              </div>

              {/* Step-by-step Dry-Run Table */}
              <div className="rounded-lg border border-[var(--border-subtle)] overflow-hidden">
                <div className="px-4 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]">
                  Step-by-Step Dry-Run Execution Table
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] bg-[var(--bg-canvas)]">
                        <th className="py-2 px-3 font-medium">Step</th>
                        <th className="py-2 px-3 font-medium">Line</th>
                        <th className="py-2 px-3 font-medium">Statement</th>
                        <th className="py-2 px-3 font-medium">Variable State</th>
                        <th className="py-2 px-3 font-medium">Output</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {question.dryRunSteps.map((row) => (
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
        </div>
      )}

      {/* Format: Find the Error */}
      {question.format === 'find_error' && (
        <div className="space-y-4">
          <CodeDisplay
            code={question.buggyCode}
            highlightLine={showFeedback ? question.errorLineNumber : answer.errorLine}
            fontSize={editorFontSize}
          />

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              1. Select the Faulty Line Number
            </label>
            <div className="flex flex-wrap gap-1.5">
              {question.buggyCode.split('\n').map((_, idx) => {
                const lineNum = idx + 1;
                const selected = answer.errorLine === lineNum;
                const isActual = question.errorLineNumber === lineNum;
                let cls =
                  'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[#287C70]/50';
                if (selected && !showFeedback) {
                  cls = 'border-[#287C70] bg-[#287C70] text-white';
                } else if (showFeedback) {
                  if (isActual)
                    cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300';
                  else if (selected && !isActual)
                    cls = 'border-rose-500 bg-rose-500/20 text-rose-700 dark:text-rose-300';
                }
                return (
                  <button
                    key={lineNum}
                    type="button"
                    disabled={readOnly}
                    onClick={() => onChange({ ...answer, errorLine: lineNum })}
                    className={`w-9 h-8 rounded-lg border text-xs font-mono tabular-nums transition-colors ${cls}`}
                  >
                    L{lineNum}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              2. Identify the Root Cause ({question.errorType})
            </label>
            <div className="space-y-2">
              {question.errorOptions.map((opt, idx) => {
                const selected = answer.errorReasonIndex === idx;
                const isCorrect = question.correctErrorOptionIndex === idx;
                let cls =
                  'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[#287C70]/50';
                if (selected && !showFeedback) {
                  cls = 'border-[#287C70] bg-[var(--bg-mint-soft)] text-[var(--text-primary)]';
                } else if (showFeedback) {
                  if (isCorrect)
                    cls = 'border-emerald-500/70 bg-emerald-500/10 text-emerald-800 dark:text-emerald-100';
                  else if (selected && !isCorrect)
                    cls = 'border-rose-500/70 bg-rose-500/10 text-rose-800 dark:text-rose-100';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={readOnly}
                    onClick={() => onChange({ ...answer, errorReasonIndex: idx })}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-xs sm:text-sm transition-colors flex items-center justify-between gap-3 ${cls}`}
                  >
                    <span>{opt}</span>
                    {showFeedback && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    )}
                    {showFeedback && selected && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Format D: Debug the Code */}
      {question.format === 'debug_code' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Identify the Bug (brief note)
            </label>
            <input
              type="text"
              disabled={readOnly}
              value={answer.bugDescription ?? ''}
              onChange={(e) => onChange({ ...answer, bugDescription: e.target.value })}
              placeholder="e.g., Used = instead of == on line 7, or off-by-one <= bound..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#287C70]"
            />
          </div>

          <CodeEditor
            label="Fix the C++ Program Below"
            value={answer.code ?? question.buggyCode}
            onChange={(code) => onChange({ ...answer, code })}
            onReset={() => onChange({ ...answer, code: question.buggyCode })}
            disabled={readOnly}
            fontSize={editorFontSize}
            minHeight={250}
          />

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={runningSandbox}
                onClick={() => handleRunBackendEval('submit')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{runningSandbox ? 'Evaluating on Sandbox...' : 'Verify Fix Against Test Cases'}</span>
              </button>
              <span className="text-xs text-[var(--text-muted)]">
                Runs safely in the backend C++ sandbox evaluator.
              </span>
            </div>
          )}

          {sandboxError && (
            <div className="flex items-center gap-2 p-3 rounded-lg border border-rose-500/50 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{sandboxError}</span>
            </div>
          )}

          {evaluation?.compileError && (
            <div className="p-3 rounded-lg border border-rose-500/50 bg-rose-500/10 text-xs font-mono text-rose-600 dark:text-rose-200">
              Compile Error: {evaluation.compileError}
            </div>
          )}

          {evaluation?.testCaseResults && evaluation.testCaseResults.length > 0 && (
            <div className="rounded-lg border border-[var(--border-subtle)] overflow-hidden">
              <div className="px-4 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-between">
                <span>Test Case Verification</span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {evaluation.testCaseResults.filter((t) => t.passed).length}/
                  {evaluation.testCaseResults.length} Passed
                </span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {evaluation.testCaseResults.map((tc, idx) => (
                  <div key={tc.id} className="px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {tc.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                      <span className="font-medium text-[var(--text-primary)]">
                        Test {idx + 1} {tc.isHidden ? '(Hidden)' : ''}
                      </span>
                      {!tc.isHidden && (
                        <span className="font-mono text-[var(--text-muted)]">
                          in: {JSON.stringify(tc.stdin)} · expected: {JSON.stringify(tc.expectedOutput)} · got:{' '}
                          {JSON.stringify(tc.actualOutput.trim())}
                        </span>
                      )}
                    </div>
                    <span className={tc.passed ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-rose-600 dark:text-rose-400 font-medium'}>
                      {tc.passed ? 'Passed' : tc.error || 'Failed'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {showFeedback && (
            <div className="space-y-3">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)] space-y-1">
                <div className="font-medium text-[var(--text-primary)]">
                  Bug Location: Line {question.bugLineNumber}
                </div>
                <p>{question.bugSummary}</p>
              </div>
              <CodeDisplay
                title="Reference Corrected Solution"
                code={question.correctedCode}
                fontSize={editorFontSize}
              />
            </div>
          )}
        </div>
      )}

      {/* Format F: Fill in the Blanks */}
      {question.format === 'fill_blanks' && renderFillBlanks()}

      {/* Format G: Code Arrangement */}
      {question.format === 'code_arrangement' && renderCodeArrangement()}

      {/* Format H: Short Coding Challenges */}
      {question.format === 'coding_challenge' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="text-xs text-[var(--text-muted)] mb-1">Sample Input</div>
              <pre className="font-mono text-xs text-[var(--text-primary)] whitespace-pre-wrap">
                {question.sampleInput || '(none)'}
              </pre>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="text-xs text-[var(--text-muted)] mb-1">Expected Output</div>
              <pre className="font-mono text-xs text-emerald-700 dark:text-emerald-300 whitespace-pre-wrap">
                {question.sampleOutput}
              </pre>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="text-xs text-[var(--text-muted)] mb-1">Constraints</div>
              <p className="font-mono text-xs text-[var(--text-secondary)]">{question.constraints}</p>
            </div>
          </div>

          <CodeEditor
            label="C++ Solution Editor"
            value={answer.code ?? question.starterCode}
            onChange={(code) => onChange({ ...answer, code })}
            onReset={() => onChange({ ...answer, code: question.starterCode })}
            disabled={readOnly}
            fontSize={editorFontSize}
            minHeight={270}
          />

          {!readOnly && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={runningSandbox}
                  onClick={() => handleRunBackendEval('sample')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 text-[#287C70] dark:text-[#75C9AE]" />
                  <span>{runningSandbox ? 'Running...' : 'Run Sample Tests'}</span>
                </button>
                <button
                  type="button"
                  disabled={runningSandbox}
                  onClick={() => handleRunBackendEval('submit')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>{runningSandbox ? 'Evaluating...' : 'Evaluate All Test Cases'}</span>
                </button>
              </div>

              {/* Custom Input Runner */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Custom Standard Input (stdin)
                  </label>
                  <button
                    type="button"
                    disabled={runningSandbox}
                    onClick={() => handleRunBackendEval('custom')}
                    className="text-xs text-[#287C70] dark:text-[#75C9AE] hover:underline font-medium whitespace-nowrap shrink-0"
                  >
                    Run Custom Input
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={customStdin}
                  onChange={(e) => setCustomStdin(e.target.value)}
                  className="w-full rounded-lg border border-[var(--code-border)] bg-[var(--code-bg)] px-3 py-2 text-xs font-mono text-[#E9F5F2] focus:outline-none focus:border-[#75C9AE]"
                />
                {customOutput && (
                  <div className="rounded-lg border border-[var(--code-border)] bg-[var(--code-bg)] p-2.5 text-xs font-mono">
                    {!customOutput.compiled ? (
                      <span className="text-rose-400">Compile Error: {customOutput.compileError}</span>
                    ) : customOutput.runtimeError ? (
                      <span className="text-rose-400">Runtime Error: {customOutput.runtimeError}</span>
                    ) : (
                      <div className="space-y-1">
                        <div className="text-[#8EB2A9]">
                          stdout ({customOutput.stepsExecuted ?? 0} steps):
                        </div>
                        <pre className="text-[#75C9AE] whitespace-pre-wrap">
                          {customOutput.stdout || '(empty output)'}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {sandboxError && (
            <div className="flex items-center gap-2 p-3 rounded-lg border border-rose-500/50 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{sandboxError}</span>
            </div>
          )}

          {evaluation?.compileError && (
            <div className="p-3 rounded-lg border border-rose-500/50 bg-rose-500/10 text-xs font-mono text-rose-600 dark:text-rose-200">
              Compile Error: {evaluation.compileError}
            </div>
          )}

          {evaluation?.testCaseResults && evaluation.testCaseResults.length > 0 && (
            <div className="rounded-lg border border-[var(--border-subtle)] overflow-hidden">
              <div className="px-4 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-between">
                <span>Backend Sandbox Test Results</span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {evaluation.testCaseResults.filter((t) => t.passed).length}/
                  {evaluation.testCaseResults.length} Passed
                </span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {evaluation.testCaseResults.map((tc, idx) => (
                  <div key={tc.id} className="px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {tc.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                      <span className="font-medium text-[var(--text-primary)]">
                        Test {idx + 1} {tc.isHidden ? '(Hidden)' : ''}
                      </span>
                      {!tc.isHidden && (
                        <span className="font-mono text-[var(--text-muted)]">
                          in: {JSON.stringify(tc.stdin)} · exp: {JSON.stringify(tc.expectedOutput)} · got:{' '}
                          {JSON.stringify(tc.actualOutput.trim())}
                        </span>
                      )}
                    </div>
                    <span className={tc.passed ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-rose-600 dark:text-rose-400 font-medium'}>
                      {tc.passed ? 'Passed' : tc.error || 'Failed'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {showFeedback && (
            <CodeDisplay
              title="Reference Solution"
              code={question.referenceSolution}
              fontSize={editorFontSize}
            />
          )}
        </div>
      )}

      {/* Shared Post-Submission Explanation */}
      {showFeedback && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#287C70] dark:text-[#75C9AE]">
              Detailed Explanation
            </span>
            {evaluation && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  evaluation.isCorrect
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {evaluation.isCorrect ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span className="font-mono tabular-nums">
                  {evaluation.marksEarned} / {evaluation.maxMarks} marks
                </span>
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{question.explanation}</p>
          {question.conceptExample && (
            <div className="pt-2">
              <CodeDisplay
                title="Concept Example"
                code={question.conceptExample}
                fontSize={editorFontSize}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
