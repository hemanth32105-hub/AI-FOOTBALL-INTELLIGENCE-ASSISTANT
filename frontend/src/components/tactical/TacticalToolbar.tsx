import React from 'react';
import type { TacticalViewMode } from '../../types/tactical';

interface TacticalToolbarProps {
  activeView: TacticalViewMode;
  onViewChange: (view: TacticalViewMode) => void;
  homeTeamName?: string;
  awayTeamName?: string;
}

export const TacticalToolbar: React.FC<TacticalToolbarProps> = ({
  activeView,
  onViewChange,
  homeTeamName,
  awayTeamName,
}) => {
  const tabs: Array<{ id: TacticalViewMode; label: string; icon: string }> = [
    { id: 'shot_map', label: 'Shot Map', icon: '🎯' },
    { id: 'heatmap', label: 'Spatial Heatmaps', icon: '🔥' },
    { id: 'passing_network', label: 'Passing Networks', icon: '🕸️' },
    { id: 'formations', label: 'Starting Formations', icon: '📋' },
    { id: 'event_distribution', label: 'Event Distribution', icon: '📊' },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xl">
      {/* Sub-view Nav Tabs */}
      <div className="flex items-center space-x-1.5 overflow-x-auto scrollbar-thin">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onViewChange(tab.id)}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
              activeView === tab.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Match Context Pill */}
      {homeTeamName && awayTeamName && (
        <div className="text-xs font-medium text-slate-300 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800">
          <span className="text-indigo-400 font-bold">{homeTeamName}</span>
          <span className="text-slate-500 mx-2">vs</span>
          <span className="text-emerald-400 font-bold">{awayTeamName}</span>
        </div>
      )}
    </div>
  );
};
