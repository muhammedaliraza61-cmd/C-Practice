import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eraser,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import { AiTutorSeed, TestCaseSpec, UserProfile } from '../types';
import { CodeEditor } from './CodeEditor';

interface PlaygroundPreset {
  id: string;
  title: string;
  description: string;
  code: string;
  defaultStdin: string;
  testCases: TestCaseSpec[];
}

const PRESETS: PlaygroundPreset[] = [
  {
    id: 'sum_avg',
    title: 'Sum & Average of N Numbers',
    description: 'Reads N followed by N integers and prints their sum and exact floating-point average.',
    code: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int sum = 0;
    for (int i = 0; i < n; i++) {
        int val;
        cin >> val;
        sum += val;
    }
    double avg = static_cast<double>(sum) / n;
    cout << sum << " " << avg << endl;
    return 0;
}`,
    defaultStdin: '4\n10 20 30 45',
    testCases: [
      { id: 'ptc-1', stdin: '4\n10 20 30 45', expectedOutput: '105 26.25' },
      { id: 'ptc-2', stdin: '3\n5 10 15', expectedOutput: '30 10' },
    ],
  },
  {
    id: 'prime_fn',
    title: 'Prime Checker Function',
    description: 'Checks whether an integer N is prime using a helper function.',
    code: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    if (n <= 1) return false;
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) return false;
    }
    return true;
}

int main() {
    int n;
    cin >> n;
    cout << (isPrime(n) ? "PRIME" : "NOT PRIME") << endl;
    return 0;
}`,
    defaultStdin: '29',
    testCases: [
      { id: 'ptc-1', stdin: '29', expectedOutput: 'PRIME' },
      { id: 'ptc-2', stdin: '1', expectedOutput: 'NOT PRIME' },
      { id: 'ptc-3', stdin: '21', expectedOutput: 'NOT PRIME' },
    ],
  },
  {
    id: 'array_reverse',
    title: 'Reverse Array Elements',
    description: 'Reads N elements into an array and prints them in reverse order.',
    code: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int arr[50];
    for (int i = 0; i < n; i++) {
        cin >> arr[i];
    }
    for (int i = n - 1; i >= 0; i--) {
        cout << arr[i];
        if (i > 0) cout << " ";
    }
    cout << endl;
    return 0;
}`,
    defaultStdin: '5\n10 20 30 40 50',
    testCases: [
      { id: 'ptc-1', stdin: '5\n10 20 30 40 50', expectedOutput: '50 40 30 20 10' },
      { id: 'ptc-2', stdin: '3\n7 2 9', expectedOutput: '9 2 7' },
    ],
  },
  {
    id: 'ascii_shift',
    title: 'ASCII Case Toggle',
    description: 'Reads a single character and toggles lowercase <-> uppercase via ASCII arithmetic.',
    code: `#include <iostream>
using namespace std;

int main() {
    char ch;
    cin >> ch;
    if (ch >= 'a' && ch <= 'z') {
        ch = ch - ('a' - 'A');
    } else if (ch >= 'A' && ch <= 'Z') {
        ch = ch + ('a' - 'A');
    }
    cout << ch << endl;
    return 0;
}`,
    defaultStdin: 'g',
    testCases: [
      { id: 'ptc-1', stdin: 'g', expectedOutput: 'G' },
      { id: 'ptc-2', stdin: 'K', expectedOutput: 'k' },
    ],
  },
];

interface PlaygroundViewProps {
  profile: UserProfile;
  authToken: string | null;
  onOpenAiTutor: (seed: AiTutorSeed) => void;
  onRecordedRun?: () => void;
}

export const PlaygroundView: React.FC<PlaygroundViewProps> = ({
  profile,
  authToken,
  onOpenAiTutor,
  onRecordedRun,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<PlaygroundPreset>(PRESETS[0]);
  const [code, setCode] = useState<string>(PRESETS[0].code);
  const [stdin, setStdin] = useState<string>(PRESETS[0].defaultStdin);
  const [running, setRunning] = useState(false);

  const [singleResult, setSingleResult] = useState<{
    compiled: boolean;
    stdout: string;
    compileError?: string;
    runtimeError?: string;
    errorExplanation?: string;
    stepsExecuted?: number;
  } | null>(null);

  const [testResults, setTestResults] = useState<{
    compiled: boolean;
    compileError?: string;
    errorExplanation?: string;
    passedCount: number;
    totalCount: number;
    results: {
      id: string;
      passed: boolean;
      stdin: string;
      expectedOutput: string;
      actualOutput: string;
      error?: string;
    }[];
  } | null>(null);

  const [networkError, setNetworkError] = useState<string | null>(null);

  const handleSelectPreset = (preset: PlaygroundPreset) => {
    setSelectedPreset(preset);
    setCode(preset.code);
    setStdin(preset.defaultStdin);
    setSingleResult(null);
    setTestResults(null);
    setNetworkError(null);
  };

  const handleReset = () => {
    setCode(selectedPreset.code);
    setStdin(selectedPreset.defaultStdin);
    setSingleResult(null);
    setTestResults(null);
    setNetworkError(null);
  };

  const handleClear = () => {
    setCode(`#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}`);
    setStdin('');
    setSingleResult(null);
    setTestResults(null);
    setNetworkError(null);
  };

  const runSandbox = async (withTestCases: boolean) => {
    setRunning(true);
    setNetworkError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/playground/run', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          code,
          stdin,
          testCases: withTestCases ? selectedPreset.testCases : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNetworkError(data.error || 'Playground execution failed.');
        return;
      }

      if (withTestCases) {
        setSingleResult(null);
        setTestResults(data);
      } else {
        setTestResults(null);
        setSingleResult(data);
      }
      onRecordedRun?.();
    } catch {
      setNetworkError('Unable to reach backend C++ sandbox service.');
    } finally {
      setRunning(false);
    }
  };

  const activeError =
    singleResult?.compileError ||
    singleResult?.runtimeError ||
    testResults?.compileError;
  const activeExplanation =
    singleResult?.errorExplanation || testResults?.errorExplanation;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Interactive C++ Playground
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Write, test, and trace C++ Programming Fundamentals programs in a safe server-side sandbox.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenAiTutor({
                mode: 'line_by_line',
                code,
                topicTitle: selectedPreset.title,
                nonce: Date.now(),
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-medium text-[#287C70] dark:text-[#75C9AE] transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E8A78C]" />
            <span>Explain Code with AI</span>
          </button>
        </div>
      </div>

      {/* Preset Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((preset) => {
          const active = preset.id === selectedPreset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#287C70] bg-[#287C70] text-white shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {preset.title}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Code Editor & Controls */}
        <div className="lg:col-span-7 space-y-4">
          <CodeEditor
            label={selectedPreset.title}
            value={code}
            onChange={setCode}
            fontSize={profile.editorFontSize}
            minHeight={340}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={running}
                onClick={() => runSandbox(false)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#287C70] hover:bg-[#1F645A] disabled:opacity-50 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                <span>{running ? 'Running...' : 'Run Code'}</span>
              </button>

              <button
                type="button"
                disabled={running}
                onClick={() => runSandbox(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
              >
                <Terminal className="w-3.5 h-3.5 text-[#287C70] dark:text-[#75C9AE]" />
                <span>Run Sample Test Cases</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Input / Output Console & Sample Test Cases */}
        <div className="lg:col-span-5 space-y-4">
          <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4 space-y-2">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Standard Input (stdin)
            </label>
            <textarea
              rows={4}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Enter program input values separated by spaces or newlines..."
              className="w-full rounded-xl border border-[var(--code-border)] bg-[var(--code-bg)] text-[#EEF7F4] p-3 text-xs font-mono focus:outline-none focus:border-[#75C9AE]"
            />
          </div>

          <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Output Console (stdout)
              </span>
              {singleResult?.compiled && !singleResult.runtimeError && (
                <span className="text-[11px] font-mono tabular-nums text-[#287C70] dark:text-[#75C9AE]">
                  Completed · {singleResult.stepsExecuted} steps
                </span>
              )}
            </div>

            {networkError && (
              <div className="p-3 rounded-xl border border-rose-500/50 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-400">
                {networkError}
              </div>
            )}

            {activeError ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl border border-rose-500/50 bg-rose-500/10 text-xs font-mono text-rose-700 dark:text-rose-300 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{singleResult?.compileError || testResults?.compileError ? 'Compilation Error' : 'Runtime Error'}</span>
                  </div>
                  <p>{activeError}</p>
                </div>

                {activeExplanation && (
                  <div className="p-3 rounded-xl border border-[#E8A78C]/60 bg-[#E8A78C]/15 text-xs text-[var(--text-primary)] space-y-2">
                    <div className="font-semibold text-[#9B5436] dark:text-[#E8A78C]">Why this happened</div>
                    <p>{activeExplanation}</p>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAiTutor({
                          mode: 'error',
                          code,
                          error: activeError,
                          nonce: Date.now(),
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#287C70] dark:text-[#75C9AE] hover:underline"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ask AI Tutor for Detailed Fix</span>
                    </button>
                  </div>
                )}
              </div>
            ) : singleResult ? (
              <pre className="rounded-xl border border-[var(--code-border)] bg-[var(--code-bg)] p-3.5 font-mono text-xs text-[#75C9AE] whitespace-pre-wrap min-h-[96px]">
                {singleResult.stdout || '(program produced no output)'}
              </pre>
            ) : (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-muted)]">
                Click <strong>Run Code</strong> to execute with your custom input, or <strong>Run Sample Test Cases</strong> to verify all sample cases.
              </div>
            )}
          </div>

          {/* Sample Test Cases Panel */}
          <div className="arctic-card rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Sample Test Cases ({selectedPreset.testCases.length})
              </span>
              {testResults && (
                <span className="text-xs font-mono tabular-nums font-semibold text-[#287C70] dark:text-[#75C9AE]">
                  {testResults.passedCount}/{testResults.totalCount} Passed
                </span>
              )}
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {selectedPreset.testCases.map((tc, idx) => {
                const resRow = testResults?.results.find((r) => r.id === tc.id);
                return (
                  <div key={tc.id} className="p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[var(--text-primary)]">
                        Sample Case {idx + 1}
                      </span>
                      {resRow && (
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            resRow.passed ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {resRow.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{resRow.passed ? 'Passed' : 'Failed'}</span>
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      Input: {JSON.stringify(tc.stdin)} · Expected: {JSON.stringify(tc.expectedOutput)}
                    </div>
                    {resRow && !resRow.passed && (
                      <div className="font-mono text-[11px] text-rose-400">
                        Actual: {JSON.stringify(resRow.actualOutput.trim())}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
