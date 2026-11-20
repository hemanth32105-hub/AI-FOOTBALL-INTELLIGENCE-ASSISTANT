import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { AlertCircle, CheckCircle2, ArrowRightLeft } from 'lucide-react';
import type { PlayerComparisonOut, PlayerParticipation } from '../../types/playerAnalytics';

interface PlayerComparisonViewProps {
  comparison: PlayerComparisonOut;
  allPlayers: PlayerParticipation[];
  onSelectPlayer1: (playerId: number) => void;
  onSelectPlayer2: (playerId: number) => void;
}

export const PlayerComparisonView: React.FC<PlayerComparisonViewProps> = ({
  comparison,
  allPlayers,
  onSelectPlayer1,
  onSelectPlayer2,
}) => {
  const { player_1, player_2, is_compatible_roles, compatibility_note, radar_metrics } = comparison;

  // Transform radar metrics for Recharts
  const chartData = radar_metrics.map((m) => ({
    metric: m.label,
    player1: m.player_1_norm,
    player2: m.player_2_norm,
    p1Raw: m.player_1_raw,
    p2Raw: m.player_2_raw,
    unit: m.unit || '',
  }));

  const p1 = player_1.participation;
  const p2 = player_2.participation;

  const renderMetricComparisonRow = (
    label: string,
    val1: number | null | undefined,
    val2: number | null | undefined,
    suffix: string = '',
    higherIsBetter: boolean = true
  ) => {
    const v1 = val1 ?? 0;
    const v2 = val2 ?? 0;
    const p1Wins = higherIsBetter ? v1 > v2 : v1 < v2;
    const p2Wins = higherIsBetter ? v2 > v1 : v2 < v1;
    const isTie = v1 === v2;

    return (
      <div className="py-2 px-3 rounded-lg hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs border-b border-slate-800/40 last:border-b-0">
        <div className={`w-28 text-left font-mono font-bold ${p1Wins && !isTie ? 'text-emerald-400' : 'text-slate-300'}`}>
          {val1 !== null && val1 !== undefined ? `${val1}${suffix}` : 'N/A'}
        </div>

        <div className="flex-1 text-center font-medium text-slate-400">
          {label}
        </div>

        <div className={`w-28 text-right font-mono font-bold ${p2Wins && !isTie ? 'text-sky-400' : 'text-slate-300'}`}>
          {val2 !== null && val2 !== undefined ? `${val2}${suffix}` : 'N/A'}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Player Selectors & Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Player 1 Select */}
          <div className="w-full md:w-5/12 bg-slate-950 border border-emerald-500/30 rounded-xl p-4">
            <div className="flex items-center space-x-3 mb-3">
              <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-mono font-bold text-xs">
                #{p1.jersey_number ?? '-'}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">{p1.player_name}</div>
                <div className="text-[11px] text-emerald-400 truncate font-medium">
                  {p1.team_name} • {p1.position_name || p1.role}
                </div>
              </div>
            </div>

            <select
              value={p1.player_id}
              onChange={(e) => onSelectPlayer1(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-500"
            >
              {allPlayers.map((p) => (
                <option key={p.player_id} value={p.player_id}>
                  #{p.jersey_number ?? '-'} {p.player_name} ({p.team_name})
                </option>
              ))}
            </select>
          </div>

          {/* Versus Icon */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-full text-slate-400 flex items-center justify-center flex-shrink-0">
            <ArrowRightLeft className="w-5 h-5 text-indigo-400" />
          </div>

          {/* Player 2 Select */}
          <div className="w-full md:w-5/12 bg-slate-950 border border-sky-500/30 rounded-xl p-4">
            <div className="flex items-center space-x-3 mb-3">
              <span className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center font-mono font-bold text-xs">
                #{p2.jersey_number ?? '-'}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">{p2.player_name}</div>
                <div className="text-[11px] text-sky-400 truncate font-medium">
                  {p2.team_name} • {p2.position_name || p2.role}
                </div>
              </div>
            </div>

            <select
              value={p2.player_id}
              onChange={(e) => onSelectPlayer2(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-sky-500"
            >
              {allPlayers.map((p) => (
                <option key={p.player_id} value={p.player_id}>
                  #{p.jersey_number ?? '-'} {p.player_name} ({p.team_name})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Compatibility Banner */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            {is_compatible_roles ? (
              <span className="inline-flex items-center space-x-1.5 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Compatible Tactical Roles ({p1.role} vs {p2.role})</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1.5 text-amber-400 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Role Disparity Note: Comparing {p1.role} against {p2.role}</span>
              </span>
            )}
          </div>
          {compatibility_note && (
            <span className="text-slate-400 text-[11px] italic hidden sm:inline">
              {compatibility_note}
            </span>
          )}
        </div>
      </div>

      {/* Radar Chart & Key Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Normalized Radar Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
              Multi-Dimensional Tactical Radar
            </h3>
            <p className="text-[11px] text-slate-400 mb-4">
              Normalized comparison across 6 key metrics (0-100 scale).
            </p>
          </div>

          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" tick={{ fill: '#64748b', fontSize: 9 }} />
                <Radar
                  name={p1.player_name}
                  dataKey="player1"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.4}
                />
                <Radar
                  name={p2.player_name}
                  dataKey="player2"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.4}
                />
                <RechartsTooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs shadow-xl space-y-1">
                          <div className="font-bold text-slate-200">{data.metric}</div>
                          <div className="text-emerald-400 font-mono">
                            {p1.player_name}: {data.p1Raw} {data.unit} ({data.player1}%)
                          </div>
                          <div className="text-sky-400 font-mono">
                            {p2.player_name}: {data.p2Raw} {data.unit} ({data.player2}%)
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-center space-x-6 pt-3 border-t border-slate-800 text-xs">
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
              <span className="font-semibold text-slate-200">{p1.player_name}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-sky-500"></span>
              <span className="font-semibold text-slate-200">{p2.player_name}</span>
            </div>
          </div>
        </div>

        {/* Head-to-Head Ratings and Core Metrics */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
              Performance Ratings & Summary
            </h3>

            {/* Overall Ratings Card */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3 text-center">
                <div className="text-[10px] uppercase font-bold text-emerald-400 mb-1">
                  {p1.player_name} Rating
                </div>
                <div className="text-2xl font-black font-mono text-white">
                  {player_1.rating.overall_rating !== null ? player_1.rating.overall_rating.toFixed(1) : 'N/A'}
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {p1.minutes_played}' played
                </div>
              </div>

              <div className="bg-slate-950 border border-sky-500/30 rounded-xl p-3 text-center">
                <div className="text-[10px] uppercase font-bold text-sky-400 mb-1">
                  {p2.player_name} Rating
                </div>
                <div className="text-2xl font-black font-mono text-white">
                  {player_2.rating.overall_rating !== null ? player_2.rating.overall_rating.toFixed(1) : 'N/A'}
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {p2.minutes_played}' played
                </div>
              </div>
            </div>

            {/* Direct Comparison Metrics */}
            <div className="space-y-0.5">
              {renderMetricComparisonRow('Goals Scored', player_1.attacking.goals.value, player_2.attacking.goals.value)}
              {renderMetricComparisonRow('Assists', player_1.attacking.assists.value, player_2.attacking.assists.value)}
              {renderMetricComparisonRow('Expected Goals (xG)', player_1.attacking.xg.value, player_2.attacking.xg.value)}
              {renderMetricComparisonRow('Total Shots', player_1.attacking.total_shots.value, player_2.attacking.total_shots.value)}
              {renderMetricComparisonRow('Pass Completion %', player_1.passing.pass_completion_rate.value, player_2.passing.pass_completion_rate.value, '%')}
              {renderMetricComparisonRow('Key Passes', player_1.attacking.key_passes.value, player_2.attacking.key_passes.value)}
              {renderMetricComparisonRow('Progressive Passes', player_1.passing.progressive_passes.value, player_2.passing.progressive_passes.value)}
              {renderMetricComparisonRow('Tackles Won', player_1.defensive.successful_tackles.value, player_2.defensive.successful_tackles.value)}
              {renderMetricComparisonRow('Interceptions', player_1.defensive.interceptions.value, player_2.defensive.interceptions.value)}
              {renderMetricComparisonRow('Ball Recoveries', player_1.defensive.ball_recoveries.value, player_2.defensive.ball_recoveries.value)}
            </div>
          </div>

          <div className="text-[10px] text-slate-500 text-center mt-3 pt-3 border-t border-slate-800">
            Higher values highlighted in <span className="text-emerald-400 font-semibold">green</span> for {p1.player_name} and in <span className="text-sky-400 font-semibold">blue</span> for {p2.player_name}.
          </div>
        </div>
      </div>
    </div>
  );
};
