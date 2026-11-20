import React from 'react';
import type { EventDistributionOut } from '../../types/tactical';

interface EventDistributionProps {
  data: EventDistributionOut;
  periodFilter?: number | null;
  onPeriodChange: (period: number | null) => void;
}

export const EventDistribution: React.FC<EventDistributionProps> = ({
  data,
  periodFilter,
  onPeriodChange,
}) => {
  const metrics: Array<{
    key: keyof typeof data.home_team;
    label: string;
    description: string;
  }> = [
    { key: 'passes', label: 'Passes', description: 'Total attempted ball distributions' },
    { key: 'carries', label: 'Carries', description: 'Ball progressions under individual control' },
    { key: 'shots', label: 'Shots', description: 'Goal scoring attempts' },
    { key: 'pressures', label: 'Pressures', description: 'Immediate challenges applied to ball carrier' },
    { key: 'tackles', label: 'Tackles', description: 'Dispossessions and defensive duel tackles' },
    { key: 'interceptions', label: 'Interceptions', description: 'Pass trajectory cuts and disruptions' },
    { key: 'clearances', label: 'Clearances', description: 'Emergency defensive ball removals from danger' },
    { key: 'ball_recoveries', label: 'Ball Recoveries', description: 'Loose ball regains' },
    { key: 'blocks', label: 'Blocks', description: 'Pass and shot trajectory obstructions' },
    { key: 'fouls_committed', label: 'Fouls Committed', description: 'Infringements penalized by referee' },
    { key: 'aerial_duels', label: 'Aerial Duels', description: 'Contested airborne aerial challenges' },
  ];

  return (
    <div className="space-y-6">
      {/* Period Filter Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Period:</span>
          <select
            value={periodFilter ?? 'all'}
            onChange={(e) => onPeriodChange(e.target.value === 'all' ? null : Number(e.target.value))}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">Full Match (Excl. Shootout)</option>
            <option value={1}>1st Half</option>
            <option value={2}>2nd Half</option>
            <option value={3}>Extra Time 1</option>
            <option value={4}>Extra Time 2</option>
          </select>
        </div>

        {/* Legend Header */}
        <div className="flex items-center space-x-6 text-xs">
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-sm bg-indigo-500" />
            <span className="font-bold text-white">{data.home_team.team_name}</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-sm bg-emerald-500" />
            <span className="font-bold text-white">{data.away_team.team_name}</span>
          </div>
        </div>
      </div>

      {/* Comparison Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {metrics.map((m) => {
          const homeVal = Number(data.home_team[m.key] ?? 0);
          const awayVal = Number(data.away_team[m.key] ?? 0);
          const total = homeVal + awayVal;
          const homePct = total > 0 ? (homeVal / total) * 100 : 50;
          const awayPct = total > 0 ? (awayVal / total) * 100 : 50;

          return (
            <div
              key={m.key}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-2.5"
            >
              <div className="flex justify-between items-baseline">
                <div>
                  <h5 className="text-sm font-bold text-white">{m.label}</h5>
                  <p className="text-[11px] text-slate-400">{m.description}</p>
                </div>
                <div className="flex items-baseline space-x-3 font-mono font-bold text-base">
                  <span className="text-indigo-400">{homeVal}</span>
                  <span className="text-slate-600 font-normal text-xs">vs</span>
                  <span className="text-emerald-400">{awayVal}</span>
                </div>
              </div>

              {/* Proportional Split Bar */}
              <div className="w-full h-2.5 rounded-full bg-slate-950 flex overflow-hidden border border-slate-800">
                <div
                  className="bg-indigo-500 transition-all duration-300"
                  style={{ width: `${homePct}%` }}
                />
                <div
                  className="bg-emerald-500 transition-all duration-300"
                  style={{ width: `${awayPct}%` }}
                />
              </div>

              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>{homePct.toFixed(1)}%</span>
                <span>{awayPct.toFixed(1)}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
