import React from 'react';
import { Layers, Map, Navigation, ArrowUpRight } from 'lucide-react';
import type { TerritorialAnalytics as TerritorialAnalyticsType } from '../../types/teamAnalytics';

interface TerritorialAnalyticsProps {
  homeTerritorial: TerritorialAnalyticsType;
  awayTerritorial: TerritorialAnalyticsType;
  homeTeamName: string;
  awayTeamName: string;
}

export const TerritorialAnalytics: React.FC<TerritorialAnalyticsProps> = ({
  homeTerritorial,
  awayTerritorial,
  homeTeamName,
  awayTeamName,
}) => {
  const homeTilt = homeTerritorial.field_tilt_pct.value;
  const awayTilt = awayTerritorial.field_tilt_pct.value;
  const isTiltAvail = homeTilt !== null && awayTilt !== null;

  const renderTerrRow = (
    label: string,
    homeMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string },
    awayMetric: { value: number | null; unit?: string | null; numerator?: number | null; denominator?: number | null; status: string },
    sublabel?: string
  ) => {
    const isHomeAvail = homeMetric.status === 'AVAILABLE' && homeMetric.value !== null;
    const isAwayAvail = awayMetric.status === 'AVAILABLE' && awayMetric.value !== null;

    return (
      <div className="py-2.5 px-3 rounded-lg hover:bg-slate-800/40 transition-colors flex items-center justify-between text-xs border-b border-slate-800/40 last:border-b-0">
        <div className="w-24 text-left font-mono">
          <span className={`font-bold ${isHomeAvail ? 'text-emerald-400' : 'text-slate-500 italic text-[11px]'}`}>
            {isHomeAvail ? `${homeMetric.value}${homeMetric.unit ? ` ${homeMetric.unit}` : ''}` : 'N/A'}
          </span>
          {homeMetric.numerator !== undefined && homeMetric.denominator !== undefined && homeMetric.numerator !== null && homeMetric.denominator !== null && (
            <div className="text-[10px] text-slate-500">
              ({homeMetric.numerator}/{homeMetric.denominator})
            </div>
          )}
        </div>

        <div className="flex-1 text-center">
          <div className="font-medium text-slate-200">{label}</div>
          {sublabel && <div className="text-[10px] text-slate-500">{sublabel}</div>}
        </div>

        <div className="w-24 text-right font-mono">
          <span className={`font-bold ${isAwayAvail ? 'text-sky-400' : 'text-slate-500 italic text-[11px]'}`}>
            {isAwayAvail ? `${awayMetric.value}${awayMetric.unit ? ` ${awayMetric.unit}` : ''}` : 'N/A'}
          </span>
          {awayMetric.numerator !== undefined && awayMetric.denominator !== undefined && awayMetric.numerator !== null && awayMetric.denominator !== null && (
            <div className="text-[10px] text-slate-500">
              ({awayMetric.numerator}/{awayMetric.denominator})
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 rounded-xl bg-slate-900/80 border border-emerald-950/40 shadow-xl backdrop-blur-sm space-y-6">
      <div className="flex items-center justify-between border-b border-emerald-950/40 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-950/50 text-emerald-400">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Territorial Dominance & Spatial Progression</h3>
            <p className="text-xs text-slate-400">Deep final-third possession share (Field Tilt), entries into the danger zone, and ball carries</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-emerald-400 font-bold">{homeTeamName}</span>
          <span className="text-slate-600">vs</span>
          <span className="text-sky-400 font-bold">{awayTeamName}</span>
        </div>
      </div>

      {/* Field Tilt Primary Visual Gauge */}
      <div className="p-4 rounded-xl bg-slate-950/70 border border-emerald-900/40 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Map className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-slate-200">Field Tilt Share</span>
            <span className="text-slate-500 text-[11px]">(Share of match final-third completed passes, X &gt;= 80)</span>
          </div>
          <div className="flex items-center gap-4 font-mono font-bold">
            <span className="text-emerald-400">{isTiltAvail ? `${homeTilt}%` : 'N/A'}</span>
            <span className="text-slate-600">:</span>
            <span className="text-sky-400">{isTiltAvail ? `${awayTilt}%` : 'N/A'}</span>
          </div>
        </div>

        {/* Dual Gauge Bar */}
        <div className="h-3 w-full bg-slate-800 rounded-full flex overflow-hidden shadow-inner">
          {isTiltAvail ? (
            <>
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-700"
                style={{ width: `${homeTilt}%` }}
                title={`${homeTeamName}: ${homeTilt}% Field Tilt`}
              />
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-sky-600 transition-all duration-700"
                style={{ width: `${awayTilt}%` }}
                title={`${awayTeamName}: ${awayTilt}% Field Tilt`}
              />
            </>
          ) : (
            <div className="w-full h-full bg-slate-800 flex items-center justify-center text-[10px] text-slate-500">
              Field Tilt Unavailable
            </div>
          )}
        </div>
      </div>

      {/* Progression & Final-Third Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <Navigation className="w-4 h-4 text-emerald-400" />
            <span>Final Third Penetration</span>
          </div>
          <div className="space-y-1">
            {renderTerrRow('Final Third Entries', homeTerritorial.final_third_entries, awayTerritorial.final_third_entries, 'Passes & carries crossing into X >= 80')}
            {renderTerrRow('Final Third Completed Passes', homeTerritorial.final_third_passes, awayTerritorial.final_third_passes, 'Passes originating in attacking third')}
            {renderTerrRow('Final Third Carries', homeTerritorial.final_third_carries, awayTerritorial.final_third_carries, 'Ball carries originating in X >= 80')}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800/60">
            <ArrowUpRight className="w-4 h-4 text-sky-400" />
            <span>Ball Progression Velocity</span>
          </div>
          <div className="space-y-1">
            {renderTerrRow('Progressive Carries', homeTerritorial.progressive_carries, awayTerritorial.progressive_carries, 'Carries gaining >=10u towards goal')}
            {renderTerrRow('Field Tilt Metric Share', homeTerritorial.field_tilt_pct, awayTerritorial.field_tilt_pct, 'Territorial possession proxy')}
          </div>
        </div>
      </div>
    </div>
  );
};
