import React from 'react';
import { Plus, MessageSquare, Trash2, Clock } from 'lucide-react';
import type { AIConversationSummary } from '../../types/ai';

interface AIConversationSidebarProps {
  conversations: AIConversationSummary[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string, e: React.MouseEvent) => void;
}

export const AIConversationSidebar: React.FC<AIConversationSidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
}) => {
  return (
    <div className="w-full md:w-64 bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col h-[650px] shadow-lg">
      {/* New Session Button */}
      <button
        onClick={onNewConversation}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs transition-colors shadow-sm mb-3"
      >
        <Plus className="w-4 h-4" />
        <span>New Analysis</span>
      </button>

      {/* History Header */}
      <div className="px-1 mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <span>Analysis Sessions</span>
        <span className="text-slate-500">{conversations.length}</span>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
        {conversations.length === 0 ? (
          <div className="text-center py-10 px-2 text-slate-500 text-xs">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p>No active sessions.</p>
            <p className="text-[10px] text-slate-600 mt-1">Start a query to begin analysis.</p>
          </div>
        ) : (
          conversations.map((c) => {
            const isActive = c.conversation_id === activeConversationId;
            return (
              <div
                key={c.conversation_id}
                onClick={() => onSelectConversation(c.conversation_id)}
                className={`group relative flex items-start justify-between p-2.5 rounded-lg cursor-pointer border text-left transition-all ${
                  isActive
                    ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                    : 'bg-slate-800/40 hover:bg-slate-800/80 border-slate-800/80 text-slate-300'
                }`}
              >
                <div className="flex-1 min-w-0 pr-2">
                  <p className="text-xs font-medium truncate">{c.title || 'Analysis Session'}</p>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(c.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="bg-slate-700/60 px-1 py-0.2 rounded font-mono">
                      {c.message_count} msgs
                    </span>
                  </div>
                </div>

                <button
                  onClick={(e) => onDeleteConversation(c.conversation_id, e)}
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 p-1 transition-opacity"
                  title="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
