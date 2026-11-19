import React from 'react';
import { AlertCircle, Info } from 'lucide-react';
import type { MatchStatisticsInfo } from '../../types/api';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

interface MatchStatisticsProps {
  statistics: MatchStatisticsInfo | null;
  loading?: boolean;
  error?: string | null;
}

interface StatRowProps {
  label: string;
  homeValue: number | string | null | undefined;
  awayValue: number | string | null | undefined;
  homeRaw?: number;
  awayRaw?: number;
  subtext?: string;
  isRate?: boolean;
  highlightHigher?: boolean;
}

const StatRow: React.FC<StatRowProps> = ({
  label,
  homeValue,
  awayValue,
  homeRaw,
  awayRaw,
  subtext,
  isRate = false,
  highlightHigher = true,
}) => {
  const isHomeUnavailable = homeValue === null || homeValue === undefined;
  const isAwayUnavailable = awayValue === null || awayValue === undefined;

  // Percentage calculations for comparison bar
  const numHome = typeof homeRaw === 'number' ? homeRaw : typeof homeValue === 'number' ? homeValue : 0;
  const numAway = typeof awayRaw === 'number' ? awayRaw : typeof awayValue === 'number' ? awayValue : 0;
  const total = numHome + numAway;

  const homePct = total > 0 ? (numHome / total) * 100 : 50;
  const awayPct = total > 0 ? (numAway / total) * 100 : 50;

  const isHomeWinner = highlightHigher && numHome > numAway;
  const isAwayWinner = highlightHigher && numAway > numHome;

  return (
    <div className="py-2.5 border-b border-emerald-950/30 last:border-b-0 space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        {/* Home Value */}
        <div className={`w-20 text-left font-mono font-bold ${
          isHomeUnavailable
            ? 'text-slate-500 italic font-normal text-[11px]'
            : isHomeWinner
            ? 'text-emerald-400'
            : 'text-slate-200'
        }`}>
          {isHomeUnavailable ? 'Unavailable' : homeValue}
          {isRate && !isHomeUnavailable && '%'}
        </div>

        {/* Metric Label */}
        <div className="flex-1 text-center">
          <span className="text-xs font-medium text-slate-300">{label}</span>
          {subtext && <div className="text-[10px] text-slate-500 font-mono">{subtext}</div>}
        </div>

        {/* Away Value */}
        <div className={`w-20 text-right font-mono font-bold ${
          isAwayUnavailable
            ? 'text-slate-500 italic font-normal text-[11px]'
            : isAwayWinner
            ? 'text-sky-400'
            : 'text-slate-200'
        }`}>
          {isAwayUnavailable ? 'Unavailable' : awayValue}
          {isRate && !isAwayUnavailable && '%'}
        </div>
      </div>

      {/* Comparison Visual Bar */}
      {!isHomeUnavailable && !isAwayUnavailable && (
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#050a07]">
          <div
            style={{ width: `${homePct}%` }}
            className={`transition-all duration-300 ${
              isHomeWinner ? 'bg-emerald-400' : 'bg-emerald-600/70'
            }`}
          />
          <div
            style={{ width: `${awayPct}%` }}
            className={`transition-all duration-300 ${
              isAwayWinner ? 'bg-sky-400' : 'bg-sky-600/70'
            }`}
          />
        </div>
      )}
    </div>
  );
};

export const MatchStatistics: React.FC<MatchStatisticsProps> = ({
  statistics,
  loading = false,
  error = null,
}) => {
  if (loading) {
    return (
      <Card title="Match Statistics" subtitle="Calculating verified event metrics...">
        <div className="py-8 text-center text-xs text-amber-400 font-mono">
          Deriving statistical metrics from StatsBomb events...
        </div>
      </Card>
    );
  }

  if (error || !statistics) {
    return (
      <Card title="Match Statistics" subtitle="Telemetry verification">
        <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-950/30 border border-rose-900/40 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error || 'Match event statistics are not available for this game.'}</span>
        </div>
      </Card>
    );
  }

  const { home_team, away_team, has_xg, notes } = statistics;

  return (
    <Card
      pitchAccent
      title="Match Statistics"
      subtitle={`${home_team.team_name} vs ${away_team.team_name} — 100% Event-Derived Telemetry`}
      action={
        <div className="flex items-center gap-2">
          {has_xg && (
            <Badge variant="green" size="sm">
              StatsBomb xG
            </Badge>
          )}
          <Badge variant="blue" size="sm">
            Zero Mock Data
          </Badge>
        </div>
      }
    >
      {/* Team Labels Header */}
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-emerald-950/60 font-semibold text-xs tracking-wide">
        <span className="text-emerald-400">{home_team.team_name}</span>
        <span className="text-[11px] text-slate-500 font-mono uppercase">Comparison Metric</span>
        <span className="text-sky-400">{away_team.team_name}</span>
      </div>

      {/* Metrics List */}
      <div className="space-y-1">
        {/* Formations if available */}
        {(home_team.formation || away_team.formation) && (
          <StatRow
            label="Starting Formation"
            homeValue={home_team.formation || 'Not provided'}
            awayValue={away_team.formation || 'Not provided'}
            highlightHigher={false}
          />
        )}

        {/* Expected Goals */}
        <StatRow
          label="Expected Goals (xG)"
          homeValue={has_xg ? home_team.xg ?? 0.0 : null}
          awayValue={has_xg ? away_team.xg ?? 0.0 : null}
          subtext="StatsBomb shot xG model"
        />

        {/* Total Shots */}
        <StatRow
          label="Total Shots"
          homeValue={home_team.shots}
          awayValue={away_team.shots}
        />

        {/* Shots on Target */}
        <StatRow
          label="Shots on Target"
          homeValue={home_team.shots_on_target}
          awayValue={away_team.shots_on_target}
          subtext="Goals, saves & post saves"
        />

        {/* Total Passes */}
        <StatRow
          label="Total Passes"
          homeValue={home_team.passes}
          awayValue={away_team.passes}
        />

        {/* Pass Completion Rate */}
        <StatRow
          label="Pass Completion"
          homeValue={home_team.pass_completion_rate}
          awayValue={away_team.pass_completion_rate}
          homeRaw={home_team.passes_completed}
          awayRaw={away_team.passes_completed}
          isRate={true}
          subtext={`${home_team.passes_completed} vs ${away_team.passes_completed} completed`}
        />

        {/* Corners */}
        <StatRow
          label="Corner Kicks"
          homeValue={home_team.corners}
          awayValue={away_team.corners}
        />

        {/* Fouls */}
        <StatRow
          label="Fouls Committed"
          homeValue={home_team.fouls_committed}
          awayValue={away_team.fouls_committed}
          highlightHigher={false}
        />

        {/* Yellow Cards */}
        <StatRow
          label="Yellow Cards"
          homeValue={home_team.yellow_cards}
          awayValue={away_team.yellow_cards}
          highlightHigher={false}
        />

        {/* Red Cards */}
        <StatRow
          label="Red Cards"
          homeValue={home_team.red_cards}
          awayValue={away_team.red_cards}
          highlightHigher={false}
        />

        {/* Substitutions */}
        <StatRow
          label="Substitutions Made"
          homeValue={home_team.substitutions}
          awayValue={away_team.substitutions}
          highlightHigher={false}
        />

        {/* Possession (Explicitly Unavailable Notice) */}
        <div className="py-2.5 border-t border-emerald-950/40 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="font-mono text-slate-500 italic">Unavailable</span>
            <span className="font-medium text-slate-300">Ball Possession</span>
            <span className="font-mono text-slate-500 italic">Unavailable</span>
          </div>
          <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px] text-slate-500 font-mono">
            <Info className="w-3 h-3 text-amber-500/80" />
            <span>Possession unavailable: pass-count heuristics avoided per architectural specification.</span>
          </div>
        </div>
      </div>

      {/* Methodology and Shootout Notes */}
      {notes && (
        <div className="mt-4 pt-3 border-t border-emerald-950/40 flex items-start gap-2 text-[11px] text-slate-400 font-mono">
          <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
          <span>{notes}</span>
        </div>
      )}
    </Card>
  );
};
