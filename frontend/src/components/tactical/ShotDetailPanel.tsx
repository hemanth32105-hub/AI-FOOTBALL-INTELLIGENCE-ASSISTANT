import React from 'react';
import type { ShotMarkerData } from '../../types/tactical';

interface ShotDetailPanelProps {
  shot: ShotMarkerData | null;
  onClose?: () => void;
}

export const ShotDetailPanel: React.FC<ShotDetailPanelProps> = ({ shot, onClose }) => {
  if (!shot) {
    return (
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-4 text-center">
        <p className="text-sm text-slate-400">Click or hover any shot marker on the pitch to inspect details.</p>
      </div>
    );
  }

  // Format time (e.g. 73:14)
  const formattedTime = `${shot.minute}:${shot.second.toString().padStart(2, '0')}`;

  const getDangerLevel = (xg: number) => {
    if (xg >= 0.35) return { label: 'High Danger', color: 'text-rose-400 bg-rose-950/40 border-rose-800/60' };
    if (xg >= 0.15) return { label: 'Moderate Danger', color: 'text-amber-400 bg-amber-950/40 border-amber-800/60' };
    return { label: 'Low Danger', color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/60' };
  };

  const danger = getDangerLevel(shot.xg);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-3 relative">
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-slate-400 hover:text-white text-xs px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 transition"
        >
          ✕
        </button>
      )}

      {/* Header: Player and Time */}
      <div className="pr-6">
        <div className="flex items-center space-x-2">
          <span className={`inline-block w-2.5 h-2.5 rounded-full ${shot.is_goal ? 'bg-emerald-400' : 'bg-sky-400'}`} />
          <h4 className="text-base font-bold text-white tracking-tight">
            {shot.player_name || 'Unknown Player'}
          </h4>
        </div>
        <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
          <span className="font-semibold text-slate-300">{shot.team_name}</span>
          <span>•</span>
          <span className="font-mono">{formattedTime}'</span>
          <span>•</span>
          <span>{shot.period === 5 ? 'Shootout' : `Period ${shot.period}`}</span>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
        <div className="bg-slate-950/60 rounded-lg p-2.5 border border-slate-800/60">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">Expected Goals</span>
          <div className="flex items-baseline space-x-2 mt-0.5">
            <span className="text-xl font-bold font-mono text-emerald-400">{shot.xg.toFixed(3)}</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${danger.color}`}>
              {danger.label}
            </span>
          </div>
        </div>

        <div className="bg-slate-950/60 rounded-lg p-2.5 border border-slate-800/60">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">Outcome</span>
          <div className="text-base font-bold text-white mt-0.5 flex items-center space-x-1.5">
            {shot.is_goal ? (
              <span className="text-emerald-400 flex items-center space-x-1">
                <span>⚽</span>
                <span>GOAL</span>
              </span>
            ) : (
              <span>{shot.outcome}</span>
            )}
          </div>
        </div>
      </div>

      {/* Context Details */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="bg-slate-950/40 p-2 rounded border border-slate-800/40">
          <span className="text-slate-500 block text-[10px] uppercase">Play Type</span>
          <span className="font-medium text-slate-300">{shot.type}</span>
        </div>
        <div className="bg-slate-950/40 p-2 rounded border border-slate-800/40">
          <span className="text-slate-500 block text-[10px] uppercase">Body Part</span>
          <span className="font-medium text-slate-300">{shot.body_part || 'Unspecified'}</span>
        </div>
        <div className="bg-slate-950/40 p-2 rounded border border-slate-800/40">
          <span className="text-slate-500 block text-[10px] uppercase">Coordinates</span>
          <span className="font-mono text-slate-400 text-[11px]">
            {shot.x.toFixed(0)}, {shot.y.toFixed(0)}
          </span>
        </div>
      </div>
    </div>
  );
};
