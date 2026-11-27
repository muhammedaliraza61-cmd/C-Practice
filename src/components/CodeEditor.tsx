import React, { useRef } from 'react';
import { RotateCcw } from 'lucide-react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onReset?: () => void;
  label?: string;
  disabled?: boolean;
  minHeight?: number;
  fontSize?: 'sm' | 'md' | 'lg';
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  onReset,
  label = 'C++ Editor',
  disabled = false,
  minHeight = 260,
  fontSize = 'md',
}) => {
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lines = value.split('\n');
  const sizeClass =
    fontSize === 'sm' ? 'text-xs leading-6' : fontSize === 'lg' ? 'text-[15px] leading-6' : 'text-[13px] leading-6';

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = value.substring(0, start) + '    ' + value.substring(end);
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="rounded-xl border border-[var(--code-border)] bg-[var(--code-bg)] overflow-hidden focus-within:border-[#75C9AE] focus-within:ring-1 focus-within:ring-[#75C9AE]/40 transition-colors shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--code-border)] bg-[var(--code-header)]">
        <span className="text-xs font-medium text-[#CBE3DC]">{label}</span>
        {onReset && !disabled && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs text-[#A4C7BE] hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#75C9AE] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Code</span>
          </button>
        )}
      </div>

      <div className="flex relative" style={{ minHeight }}>
        <div
          ref={gutterRef}
          aria-hidden="true"
          className={`select-none py-3 px-3 text-right text-[#5E8279] bg-[#10201C] border-r border-[var(--code-border)] font-mono tabular-nums overflow-hidden shrink-0 w-12 ${sizeClass}`}
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={label}
          className={`w-full py-3 px-4 bg-transparent text-[#EEF7F4] font-mono resize-y focus:outline-none disabled:opacity-60 ${sizeClass}`}
          style={{ minHeight }}
        />
      </div>
    </div>
  );
};
