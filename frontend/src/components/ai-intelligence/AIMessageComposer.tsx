import React, { useState, useRef } from 'react';
import { Send, Sparkles } from 'lucide-react';

interface AIMessageComposerProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  disabled?: boolean;
  homeTeam: string;
  awayTeam: string;
}

export const AIMessageComposer: React.FC<AIMessageComposerProps> = ({
  onSendMessage,
  isLoading,
  disabled = false,
  homeTeam,
  awayTeam,
}) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const suggestedPrompts = [
    `Analyze ${awayTeam}'s defensive structure & field tilt`,
    `Review key chronological turning points and goals`,
    `What coaching principles from GFCC apply to this match?`,
    `Evaluate top individual player ratings and confidence`,
  ];

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading || disabled) return;
    onSendMessage(trimmed);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  return (
    <div className="space-y-3">
      {/* Suggested Prompt Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs custom-scrollbar">
        <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-1" />
        <span className="text-[11px] font-semibold text-slate-400 shrink-0">Suggestions:</span>
        {suggestedPrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => onSendMessage(prompt)}
            disabled={isLoading || disabled}
            className="shrink-0 px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 text-[11px] transition-colors disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Composer Box */}
      <div className="relative bg-slate-900 border border-slate-700/80 focus-within:border-emerald-500/80 rounded-xl p-2.5 shadow-lg transition-all">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={`Ask about ${homeTeam} vs ${awayTeam}, player performances, tactical shape, or GFCC coaching drills...`}
          rows={1}
          disabled={disabled || isLoading}
          className="w-full bg-transparent text-slate-100 text-xs sm:text-sm placeholder-slate-500 resize-none outline-none pr-12 max-h-36 custom-scrollbar"
        />

        <div className="flex items-center justify-between pt-2 mt-1 border-t border-slate-800/60 text-[11px] text-slate-500">
          <span className="hidden sm:inline flex items-center gap-1">
            <kbd className="px-1 py-0.5 bg-slate-800 text-slate-400 rounded text-[9px]">Enter</kbd> to send,{' '}
            <kbd className="px-1 py-0.5 bg-slate-800 text-slate-400 rounded text-[9px]">Shift+Enter</kbd> for newline
          </span>
          <span className="sm:hidden text-[10px]">Evidence-grounded response</span>

          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading || disabled}
            aria-label="Send query"
            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
