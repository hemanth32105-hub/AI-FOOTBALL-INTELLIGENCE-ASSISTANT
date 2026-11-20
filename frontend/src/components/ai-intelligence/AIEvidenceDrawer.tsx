import React from 'react';
import { X, CheckCircle2, BookOpen, BarChart3, Clock, Shield, Target } from 'lucide-react';
import type { EvidenceItem, CoachingCitation } from '../../types/ai';

interface AIEvidenceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  evidence: EvidenceItem[];
  citations: CoachingCitation[];
}

export const AIEvidenceDrawer: React.FC<AIEvidenceDrawerProps> = ({
  isOpen,
  onClose,
  evidence,
  citations,
}) => {
  if (!isOpen) return null;

  // Group evidence by category
  const categories = {
    match_facts: evidence.filter((e) => e.category === 'match_facts'),
    team_stats: evidence.filter((e) => e.category === 'team_stats'),
    tactical: evidence.filter((e) => e.category === 'tactical'),
    player_stats: evidence.filter((e) => e.category === 'player_stats'),
    minute_events: evidence.filter((e) => e.category === 'minute_events'),
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'team_stats':
        return <BarChart3 className="w-3.5 h-3.5 text-blue-400" />;
      case 'tactical':
        return <Shield className="w-3.5 h-3.5 text-emerald-400" />;
      case 'player_stats':
        return <Target className="w-3.5 h-3.5 text-purple-400" />;
      case 'minute_events':
        return <Clock className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-96 bg-slate-900 border-l border-slate-800 shadow-2xl z-50 flex flex-col backdrop-blur-md">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Analytical Evidence & Sources</span>
          </h3>
          <p className="text-[11px] text-slate-400">StatsBomb Data & GFCC Course Curriculum</p>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {/* Coaching Course Citations */}
        {citations.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2.5">
              <BookOpen className="w-4 h-4 text-blue-400" />
              <span>Coaching Course Knowledge (GFCC)</span>
            </div>
            <div className="space-y-2">
              {citations.map((c, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800/60 border border-blue-500/20 rounded-lg p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-blue-300">{c.document_name}</span>
                    <span className="text-[10px] bg-blue-950 text-blue-400 px-1.5 py-0.5 rounded border border-blue-800 font-mono">
                      Page {c.page_number ?? 'General'}
                    </span>
                  </div>
                  {c.section && (
                    <div className="text-[10px] text-slate-400 font-medium">{c.section}</div>
                  )}
                  <p className="text-slate-300 text-[11px] leading-relaxed italic bg-slate-900/50 p-2 rounded border border-slate-800">
                    "{c.excerpt}"
                  </p>
                  <div className="text-[9px] text-slate-500 text-right">
                    FAISS Cosine Similarity: {(c.similarity_score * 100).toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Structured Match Evidence */}
        {Object.entries(categories).map(([catKey, items]) => {
          if (items.length === 0) return null;
          const label =
            catKey === 'match_facts'
              ? 'Match Information'
              : catKey === 'team_stats'
              ? 'Team Performance Metrics'
              : catKey === 'tactical'
              ? 'Tactical Setup & Territory'
              : catKey === 'player_stats'
              ? 'Player Ratings & Stats'
              : 'Chronological Turning Points';

          return (
            <div key={catKey}>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2.5">
                {getCategoryIcon(catKey)}
                <span>{label}</span>
              </div>
              <div className="space-y-1.5">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-800/40 border border-slate-800 text-xs"
                  >
                    <div>
                      <span className="text-slate-300 font-medium">{item.metric}</span>
                      {item.context && (
                        <div className="text-[10px] text-slate-500">{item.context}</div>
                      )}
                    </div>
                    <span className="font-mono text-emerald-400 font-bold bg-slate-900/80 px-2 py-0.5 rounded border border-slate-700">
                      {String(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {evidence.length === 0 && citations.length === 0 && (
          <div className="text-center py-12 text-slate-500 text-xs">
            No specific evidence attached to this message.
          </div>
        )}
      </div>
    </div>
  );
};
