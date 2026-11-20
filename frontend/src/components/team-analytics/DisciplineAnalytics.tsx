import React from 'react';
import { AlertTriangle, Flag, ShieldAlert } from 'lucide-react';
import type { DisciplineAnalytics as DisciplineAnalyticsType } from '../../types/teamAnalytics';

interface DisciplineAnalyticsProps {
  homeDiscipline: DisciplineAnalyticsType;
  awayDiscipline: DisciplineAnalyticsType;
  homeTeamName: string;
  awayTeamName: string;
}

export const DisciplineAnalytics: React.FC<DisciplineAnalyticsProps> = ({
  homeDiscipline,
  awayDiscipline,
  homeTeamName,
  awayTeamName,
}) => {
  const renderDiscRow = (
    label: string,
    homeMetric: { value: number | null; unit?: string | null; status: string },
    awayMetric: { value: number | null; unit?: string | null; status: string },
    sublabel?: string
  ) => {
    const isHomeAvail = homeMetric.status === 'AVAILABLE' && homeMetric.value !== null;
    const isAwayAvail = awayMetric.status === 'AVAILABLE' && awayMetric.value !== null;

    return (
      <div className="py-2 px-3 rounded-lg hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs border-b border-slate-800/40 last:border-b-0">
        <div className="w-20 text-left font-mono">
          <span className={`font-bold ${isHomeAvail ? 'text-emerald-400' : 'text-slate-500 italic text-[11px]'}`}>
            {isHomeAvail ? `${homeMetric.value}${homeMetric.unit ? ` ${homeMetric.unit}` : ''}` : 'N/A'}
          </span>
        </div>

        <div className="flex-1 text-center">
          <div className="font-medium text-slate-200">{label}</div>
          {sublabel && <div className="text-[10px] text-slate-500">{sublabel}</div>}
        </div>

        <div className="w-20 text-right font-mono">
          <span className={`font-bold ${isAwayAvail ? 'text-sky-400' : 'text-slate-500 italic text-[11px]'}`}>
            {isAwayAvail ? `${awayMetric.value}${awayMetric.unit ? ` ${awayMetric.unit}` : ''}` : 'N/A'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 rounded-xl bg-slate-900/80 border border-emerald-950/40 shadow-xl backdrop-blur-sm space-y-6">
      <div className="flex items-center justify-between border-b border-emerald-950/40 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-950/50 text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Discipline & Infractions</h3>
            <p className="text-xs text-slate-400">Fouls committed, card disciplinary sanctions, offside calls, and penalty decisions</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-emerald-400 font-bold">{homeTeamName}</span>
          <span className="text-slate-600">vs</span>
          <span className="text-sky-400 font-bold">{awayTeamName}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Fouls & Offsides */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Flag className="w-4 h-4 text-amber-400" />
            <span>Infractions & Penalties</span>
          </div>
          <div className="space-y-1">
            {renderDiscRow('Fouls Committed', homeDiscipline.fouls_committed, awayDiscipline.fouls_committed, 'Fouls conceding free kicks')}
            {renderDiscRow('Offsides Conceded', homeDiscipline.offsides, awayDiscipline.offsides, 'Offside calls against the team')}
            {renderDiscRow('Penalties Conceded', homeDiscipline.penalties_conceded, awayDiscipline.penalties_conceded, 'Fouls conceding penalty kicks')}
            {renderDiscRow('Penalties Won', homeDiscipline.penalties_won, awayDiscipline.penalties_won, 'Fouls drawing penalty kicks in attack')}
          </div>
        </div>

        {/* Cards & Dismissals */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>Cards & Dismissals</span>
          </div>
          <div className="space-y-1">
            {renderDiscRow('Yellow Cards', homeDiscipline.yellow_cards, awayDiscipline.yellow_cards, 'Cautions received')}
            {renderDiscRow('Second Yellow Dismissals', homeDiscipline.second_yellow_cards, awayDiscipline.second_yellow_cards, 'Two yellow card red dismissals')}
            {renderDiscRow('Straight Red Cards', homeDiscipline.straight_red_cards, awayDiscipline.straight_red_cards, 'Direct red card sendings-off')}
            {renderDiscRow('Total Dismissals', homeDiscipline.total_dismissals, awayDiscipline.total_dismissals, 'All player sendings-off')}
          </div>
        </div>
      </div>
    </div>
  );
};
