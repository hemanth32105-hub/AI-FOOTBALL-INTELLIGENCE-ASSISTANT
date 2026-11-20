import React, { useState } from 'react';
import { Target, ArrowUpRight, Shield, AlertTriangle, ShieldAlert } from 'lucide-react';
import type {
  PlayerAttackingStats,
  PlayerPassingStats,
  PlayerDefensiveStats,
  PlayerDisciplineStats,
  PlayerGoalkeeperStats,
} from '../../types/playerAnalytics';
import type { AnalyticsMetric } from '../../types/teamAnalytics';

interface PlayerStatisticalSectionsProps {
  attacking: PlayerAttackingStats;
  passing: PlayerPassingStats;
  defensive: PlayerDefensiveStats;
  discipline: PlayerDisciplineStats;
  goalkeeping?: PlayerGoalkeeperStats | null;
  isGoalkeeper: boolean;
}

export const PlayerStatisticalSections: React.FC<PlayerStatisticalSectionsProps> = ({
  attacking,
  passing,
  defensive,
  discipline,
  goalkeeping,
  isGoalkeeper,
}) => {
  const [activeTab, setActiveTab] = useState<'attacking' | 'passing' | 'defensive' | 'discipline' | 'goalkeeping'>(
    isGoalkeeper && goalkeeping ? 'goalkeeping' : 'attacking'
  );

  const renderMetricRow = (metric: AnalyticsMetric) => {
    const isAvailable = metric.status === 'AVAILABLE' && metric.value !== null;
    return (
      <div
        key={metric.metric}
        className="py-2.5 px-3.5 rounded-lg hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs border-b border-slate-800/40 last:border-b-0"
        title={metric.methodology}
      >
        <div className="flex-1 pr-4">
          <div className="font-medium text-slate-200">{metric.label}</div>
          <div className="text-[10px] text-slate-500 font-mono line-clamp-1">{metric.methodology}</div>
        </div>

        <div className="text-right font-mono flex-shrink-0">
          <span className={`font-bold text-sm ${isAvailable ? 'text-indigo-300' : 'text-slate-500 italic text-[11px]'}`}>
            {isAvailable ? `${metric.value}${metric.unit === '%' ? '%' : ''}` : 'N/A'}
          </span>
          {metric.numerator !== undefined && metric.denominator !== undefined && metric.numerator !== null && metric.denominator !== null && (
            <div className="text-[10px] text-slate-500 font-normal">
              ({metric.numerator} / {metric.denominator})
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      {/* Category Tabs Header */}
      <div className="flex border-b border-slate-800 bg-slate-950/60 overflow-x-auto">
        {isGoalkeeper && goalkeeping && (
          <button
            onClick={() => setActiveTab('goalkeeping')}
            className={`flex items-center space-x-2 py-3 px-5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'goalkeeping'
                ? 'border-amber-500 text-amber-400 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Goalkeeping</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('attacking')}
          className={`flex items-center space-x-2 py-3 px-5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'attacking'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Target className="w-4 h-4" />
          <span>Attacking</span>
        </button>

        <button
          onClick={() => setActiveTab('passing')}
          className={`flex items-center space-x-2 py-3 px-5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'passing'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Passing & Creation</span>
        </button>

        <button
          onClick={() => setActiveTab('defensive')}
          className={`flex items-center space-x-2 py-3 px-5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'defensive'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Defending</span>
        </button>

        <button
          onClick={() => setActiveTab('discipline')}
          className={`flex items-center space-x-2 py-3 px-5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'discipline'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Discipline & Duels</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="p-4">
        {activeTab === 'attacking' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            {Object.values(attacking).map(renderMetricRow)}
          </div>
        )}

        {activeTab === 'passing' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            {Object.values(passing).map(renderMetricRow)}
          </div>
        )}

        {activeTab === 'defensive' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            {Object.values(defensive).map(renderMetricRow)}
          </div>
        )}

        {activeTab === 'discipline' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            {Object.values(discipline).map(renderMetricRow)}
          </div>
        )}

        {activeTab === 'goalkeeping' && goalkeeping && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            {Object.values(goalkeeping).map(renderMetricRow)}
          </div>
        )}
      </div>
    </div>
  );
};
