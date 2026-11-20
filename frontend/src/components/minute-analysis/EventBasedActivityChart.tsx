import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import type { MinuteAnalysisSummaryOut, MinuteSummaryItem } from '../../types/minuteAnalysis';
import { Activity } from 'lucide-react';

interface EventBasedActivityChartProps {
  summary: MinuteAnalysisSummaryOut;
  selectedMinute: number | null;
  onSelectMinute: (minute: number | null) => void;
  homeTeamName: string;
  awayTeamName: string;
}

interface ActivityTooltipProps {
  active?: boolean;
  payload?: any[];
  homeTeamName: string;
  awayTeamName: string;
}

const ActivityTooltip: React.FC<ActivityTooltipProps> = ({
  active,
  payload,
  homeTeamName,
  awayTeamName,
}) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  const item: MinuteSummaryItem = data.rawItem;

  const isHomeLead = data.netMomentum > 0;
  const isAwayLead = data.netMomentum < 0;

  return (
    <div className="p-3 rounded-lg bg-slate-900/95 border border-slate-700 shadow-xl text-xs space-y-2 backdrop-blur-md min-w-[200px]">
      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
        <span className="font-bold text-slate-100">{data.displayTime}</span>
        <span className="text-[10px] text-slate-400">Period {data.period}</span>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between items-center text-emerald-400">
          <span>{homeTeamName} Score:</span>
          <span className="font-semibold">{data.homeScore.toFixed(1)}</span>
        </div>
        <div className="flex justify-between items-center text-sky-400">
          <span>{awayTeamName} Score:</span>
          <span className="font-semibold">{data.awayScore.toFixed(1)}</span>
        </div>
        <div className="flex justify-between items-center pt-1 border-t border-slate-800 font-bold">
          <span className="text-slate-300">Net Momentum:</span>
          <span
            className={
              isHomeLead
                ? 'text-emerald-400'
                : isAwayLead
                ? 'text-sky-400'
                : 'text-slate-400'
            }
          >
            {data.netMomentum > 0 ? `+${data.netMomentum}` : data.netMomentum}
          </span>
        </div>
      </div>

      {(item.goals > 0 || item.cards > 0 || item.substitutions > 0) && (
        <div className="pt-1.5 border-t border-slate-800 space-y-1">
          {item.goals > 0 && (
            <div className="text-amber-400 font-semibold flex items-center gap-1">
              <span>⚽</span> {item.goals} Goal{item.goals > 1 ? 's' : ''}
            </div>
          )}
          {item.cards > 0 && (
            <div className="text-rose-400 font-semibold flex items-center gap-1">
              <span>🟨</span> {item.cards} Card{item.cards > 1 ? 's' : ''}
            </div>
          )}
          {item.substitutions > 0 && (
            <div className="text-indigo-400 flex items-center gap-1">
              <span>🔄</span> {item.substitutions} Sub{item.substitutions > 1 ? 's' : ''}
            </div>
          )}
        </div>
      )}

      <div className="text-[10px] text-slate-500 text-center italic pt-1">
        Click bar to focus this minute
      </div>
    </div>
  );
};

export const EventBasedActivityChart: React.FC<EventBasedActivityChartProps> = ({
  summary,
  selectedMinute,
  onSelectMinute,
  homeTeamName,
  awayTeamName,
}) => {
  // Filter out shootout (period 5) from the nominal minute momentum wave
  const regularSlices = summary.minutes.filter((m) => m.period !== 5);

  const chartData = regularSlices.map((item) => ({
    minute: item.minute,
    period: item.period,
    displayTime: item.display_time,
    netMomentum: item.net_momentum,
    homeScore: item.home_activity_score,
    awayScore: item.away_activity_score,
    goals: item.goals,
    cards: item.cards,
    subs: item.substitutions,
    totalEvents: item.total_events_count,
    rawItem: item,
  }));

  return (
    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
            Event-Based Attacking Activity (Attacking Momentum Wave Proxy)
          </h4>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
            <span>{homeTeamName} (+ Net Activity)</span>
          </div>
          <div className="flex items-center gap-1.5 text-sky-400">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
            <span>{awayTeamName} (- Net Activity)</span>
          </div>
          {selectedMinute !== null && (
            <button
              onClick={() => onSelectMinute(null)}
              className="text-xs text-amber-400 hover:underline"
            >
              Clear Focus ({selectedMinute}')
            </button>
          )}
        </div>
      </div>

      {/* Methodology Context Alert */}
      <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
        <span className="font-semibold text-emerald-400">Methodology Note:</span> Event-based attacking activity is an experimental proxy index computed from discrete StatsBomb events (Goals +5.0, Shots on Target +3.0, Other Shots +1.5, Corners +1.2, Penalty Box Entries +1.0, Progressive Actions +0.5, Attacking Third Fouls Won +0.8). It does not represent continuous player tracking, physical territory dominance, possession duration, or a scientifically validated momentum metric.
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            onClick={(e: any) => {
              if (e && e.activePayload && e.activePayload.length) {
                const clickedMin = e.activePayload[0].payload.minute;
                onSelectMinute(selectedMinute === clickedMin ? null : clickedMin);
              }
            }}
          >
            <XAxis
              dataKey="displayTime"
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              interval={9}
            />
            <YAxis
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              domain={['auto', 'auto']}
            />
            <Tooltip
              content={
                <ActivityTooltip
                  homeTeamName={homeTeamName}
                  awayTeamName={awayTeamName}
                />
              }
            />
            <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" />

            {/* Net momentum bars */}
            <Bar
              dataKey="netMomentum"
              cursor="pointer"
              fill="#10b981"
              shape={(props: any) => {
                const { x, y, width, height, value, payload } = props;
                const isSelected = selectedMinute === payload.minute;
                const fill =
                  value >= 0
                    ? isSelected
                      ? '#34d399'
                      : '#059669'
                    : isSelected
                    ? '#38bdf8'
                    : '#0284c7';
                return (
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    fill={fill}
                    rx={2}
                    className="transition-colors hover:opacity-80"
                  />
                );
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800/80">
        <span>Weights: Goals +5.0, Shots on Target +3.0, Corners +1.2, Box Entries +1.0</span>
        <span>Click any bar to filter timeline to that minute</span>
      </div>
    </div>
  );
};
