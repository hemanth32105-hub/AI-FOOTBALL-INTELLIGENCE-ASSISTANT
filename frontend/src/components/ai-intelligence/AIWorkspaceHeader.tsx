import React from 'react';
import { Cpu, Database, RefreshCw, Layers } from 'lucide-react';
import type { MatchInfo } from '../../types/api';
import type { AIStatusResponse } from '../../types/ai';

interface AIWorkspaceHeaderProps {
  selectedMatch: MatchInfo | null;
  aiStatus: AIStatusResponse | null;
  activeModel: string;
  onOpenModelModal: () => void;
  onReindex: () => void;
  isReindexing: boolean;
}

export const AIWorkspaceHeader: React.FC<AIWorkspaceHeaderProps> = ({
  selectedMatch,
  aiStatus,
  activeModel,
  onOpenModelModal,
  onReindex,
  isReindexing,
}) => {
  const isOnline = aiStatus?.ollama_available ?? false;
  const isRagIndexed = aiStatus?.rag_indexed ?? false;
  const chunkCount = aiStatus?.rag_chunk_count ?? 0;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-lg backdrop-blur-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Match Context Badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {selectedMatch?.competition_name || 'FIFA World Cup 2022'}
              </span>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                ID: {selectedMatch?.match_id || '3857276'}
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <span>{selectedMatch?.home_team?.team_name || 'Canada'}</span>
              <span className="text-emerald-400 font-mono">
                {selectedMatch ? `${selectedMatch.home_score} - ${selectedMatch.away_score}` : '1 - 2'}
              </span>
              <span>{selectedMatch?.away_team?.team_name || 'Morocco'}</span>
            </h2>
          </div>
        </div>

        {/* AI Engine Status & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Active Model Pill */}
          <button
            onClick={onOpenModelModal}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs text-slate-200 transition-colors"
            title="Click to switch Ollama model"
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-mono text-emerald-300 font-medium">{activeModel || 'mistral:latest'}</span>
            <span className="text-[10px] text-slate-400 underline">Change</span>
          </button>

          {/* Ollama Status Pill */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
              isOnline
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span>{isOnline ? 'Ollama Online' : 'Deterministic Mode'}</span>
          </div>

          {/* RAG Knowledge Status Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-950/40 border border-blue-500/30 text-blue-300 text-xs font-medium">
            <Database className="w-3.5 h-3.5 text-blue-400" />
            <span>
              GFCC Part II ({isRagIndexed ? `${chunkCount} Chunks` : 'Indexing...'})
            </span>
          </div>

          {/* Reindex Button */}
          <button
            onClick={onReindex}
            disabled={isReindexing}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors disabled:opacity-50"
            title="Force re-index coaching documents"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isReindexing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
};
