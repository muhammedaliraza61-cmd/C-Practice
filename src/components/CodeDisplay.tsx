import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeDisplayProps {
  code: string;
  highlightLine?: number;
  title?: string;
  fontSize?: 'sm' | 'md' | 'lg';
}

const KEYWORDS = new Set([
  'int',
  'double',
  'float',
  'char',
  'bool',
  'string',
  'void',
  'const',
  'if',
  'else',
  'switch',
  'case',
  'default',
  'break',
  'continue',
  'for',
  'while',
  'do',
  'return',
  'using',
  'namespace',
  'std',
  'true',
  'false',
  'static_cast',
  'long',
  'short',
  'unsigned',
]);

const IO_TOKENS = new Set(['cin', 'cout', 'endl', 'include', 'iostream', 'cmath', 'string']);

function tokenizeLine(line: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  const n = line.length;

  while (i < n) {
    // Line comment
    if (line[i] === '/' && line[i + 1] === '/') {
      nodes.push(
        <span key={`c-${i}`} className="text-[#789D93] italic">
          {line.slice(i)}
        </span>
      );
      break;
    }

    // Preprocessor
    if (i === 0 && line.trimStart().startsWith('#')) {
      nodes.push(
        <span key={`p-${i}`} className="text-[#9ADBD0]">
          {line}
        </span>
      );
      break;
    }

    // String literal
    if (line[i] === '"') {
      let j = i + 1;
      while (j < n && line[j] !== '"') {
        if (line[j] === '\\') j++;
        j++;
      }
      j = Math.min(n, j + 1);
      nodes.push(
        <span key={`s-${i}`} className="text-[#75C9AE]">
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Char literal
    if (line[i] === "'") {
      let j = i + 1;
      if (line[j] === '\\') j += 2;
      else j++;
      if (line[j] === "'") j++;
      nodes.push(
        <span key={`ch-${i}`} className="text-[#75C9AE]">
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(line[i]) && (i === 0 || !/[a-zA-Z_]/.test(line[i - 1]))) {
      let j = i;
      while (j < n && /[0-9.xXa-fA-F]/.test(line[j])) j++;
      nodes.push(
        <span key={`n-${i}`} className="text-[#E8A78C]">
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Words
    if (/[a-zA-Z_]/.test(line[i])) {
      let j = i;
      while (j < n && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (KEYWORDS.has(word)) {
        nodes.push(
          <span key={`k-${i}`} className="text-[#9ADBD0] font-medium">
            {word}
          </span>
        );
      } else if (IO_TOKENS.has(word)) {
        nodes.push(
          <span key={`io-${i}`} className="text-[#B8ECE0]">
            {word}
          </span>
        );
      } else {
        nodes.push(
          <span key={`id-${i}`} className="text-[#EEF7F4]">
            {word}
          </span>
        );
      }
      i = j;
      continue;
    }

    // Operators / punctuation
    let j = i + 1;
    while (j < n && !/[a-zA-Z0-9_"'/]/.test(line[j])) {
      j++;
    }
    nodes.push(
      <span key={`o-${i}`} className="text-[#9BBAB1]">
        {line.slice(i, j)}
      </span>
    );
    i = j;
  }

  return nodes;
}

export const CodeDisplay: React.FC<CodeDisplayProps> = ({
  code,
  highlightLine,
  title,
  fontSize = 'md',
}) => {
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\r\n/g, '\n').split('\n');

  const sizeClass =
    fontSize === 'sm' ? 'text-xs leading-5' : fontSize === 'lg' ? 'text-[15px] leading-6' : 'text-[13px] leading-6';

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="rounded-xl border border-[var(--code-border)] bg-[var(--code-bg)] overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--code-border)] bg-[var(--code-header)]">
        <span className="text-xs font-medium text-[#A4C7BE]">
          {title || 'C++ Source'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-xs text-[#A4C7BE] hover:text-white transition-colors px-2 py-1 rounded-lg hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#75C9AE] whitespace-nowrap shrink-0"
          aria-label="Copy source code"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#75C9AE]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className={`overflow-x-auto py-3 font-mono ${sizeClass}`}>
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => {
              const lineNum = idx + 1;
              const isHighlighted = highlightLine === lineNum;
              return (
                <tr
                  key={lineNum}
                  className={isHighlighted ? 'bg-[#E8A78C]/20' : 'hover:bg-white/5'}
                >
                  <td
                    className={`select-none text-right pr-4 pl-4 w-11 tabular-nums text-xs ${
                      isHighlighted ? 'text-[#E8A78C] font-semibold' : 'text-[#5E8279]'
                    }`}
                  >
                    {lineNum}
                  </td>
                  <td className="pr-4 whitespace-pre">
                    {line.length > 0 ? tokenizeLine(line) : ' '}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
