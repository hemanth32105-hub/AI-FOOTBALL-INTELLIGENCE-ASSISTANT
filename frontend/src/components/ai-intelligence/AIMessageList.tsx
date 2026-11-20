import React, { useRef, useEffect } from 'react';
import { Bot, User, CheckCircle2, Copy } from 'lucide-react';
import type { AIChatMessage, EvidenceItem, CoachingCitation } from '../../types/ai';

interface AIMessageListProps {
  messages: AIChatMessage[];
  isLoading: boolean;
  onOpenEvidence: (evidence: EvidenceItem[], citations: CoachingCitation[]) => void;
}

export const AIMessageList: React.FC<AIMessageListProps> = ({
  messages,
  isLoading,
  onOpenEvidence,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
      {messages.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
            <Bot className="w-8 h-8" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-base font-bold text-slate-100">
              AI Football Intelligence Workspace
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Ask tactical questions, evaluate player ratings, investigate momentum shifts, or query the Grassroots Football Coaching (GFCC) curriculum.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left max-w-lg w-full pt-2">
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-300">
              <span className="font-semibold text-emerald-400 block mb-1">Strict Grounding</span>
              All claims derive from verified StatsBomb match events and official GFCC documents.
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-300">
              <span className="font-semibold text-blue-400 block mb-1">Canonical Clocks</span>
              Matches chronological events with exact football clock notation (45+1', 90+2', PEN).
            </div>
          </div>
        </div>
      ) : (
        messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const hasEvidence = (msg.evidence && msg.evidence.length > 0) || (msg.citations && msg.citations.length > 0);

          return (
            <div
              key={msg.id || `msg-${idx}`}
              className={`flex gap-3 text-xs sm:text-sm ${
                isUser ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-lg bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-xl p-3.5 shadow-md space-y-2.5 ${
                  isUser
                    ? 'bg-emerald-700/80 text-white rounded-tr-none'
                    : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-tl-none'
                }`}
              >
                {/* Assistant Metadata Header */}
                {!isUser && (
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800/80 text-[10px] text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-emerald-400">e-RegragAI V2 Intelligence</span>
                      {msg.intent && (
                        <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {msg.intent}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleCopy(msg.content)}
                      className="hover:text-slate-200 p-0.5 rounded transition-colors"
                      title="Copy message"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Message Body (Markdown formatted whitespace) */}
                <div className="whitespace-pre-wrap leading-relaxed text-xs sm:text-sm font-sans space-y-2">
                  {msg.content}
                </div>

                {/* Evidence Drawer Trigger Button */}
                {!isUser && hasEvidence && (
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <button
                      onClick={() => onOpenEvidence(msg.evidence || [], msg.citations || [])}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        Verified Evidence ({msg.evidence?.length || 0} metrics
                        {msg.citations && msg.citations.length > 0
                          ? `, ${msg.citations.length} GFCC citations`
                          : ''}
                        )
                      </span>
                    </button>

                    <span className="text-[10px] text-slate-500">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-lg bg-slate-700/60 border border-slate-600/60 flex items-center justify-center text-slate-200 shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div className="flex gap-3 items-center text-xs text-slate-400">
          <div className="w-8 h-8 rounded-lg bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0 animate-pulse">
            <Bot className="w-4 h-4" />
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-slate-300">Retrieving match analytics & formulating response...</span>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
