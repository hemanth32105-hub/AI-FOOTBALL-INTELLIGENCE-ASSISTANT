import React from 'react';
import { Compass, Target, Share2, Layers, Info } from 'lucide-react';
import type { ReportTacticalAnalysis } from '../../types/api';

interface ReportTacticalSectionProps {
  tactical: ReportTacticalAnalysis;
  homeTeamName: string;
  awayTeamName: string;
}

export const ReportTacticalSection: React.FC<ReportTacticalSectionProps> = ({
  tactical,
  homeTeamName,
  awayTeamName,
}) => {
  return (
    <div id="tactical-analysis" className="space-y-4 scroll-mt-20">
      <div className="flex items-center justify-between border-b border-emerald-950 pb-2">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-bold text-white tracking-tight">
            Tactical Systems & Spatial Visualizations
          </h3>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Geometric & Spatial Breakdown
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tactical Setup */}
        <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl p-5 space-y-3 shadow-md">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-emerald-950 pb-2">
            <Layers className="w-4 h-4" />
            <span>Tactical Formations & Deployments</span>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-300 font-medium">{homeTeamName}</span>
              <span className="px-2.5 py-1 rounded bg-emerald-950 text-emerald-300 font-mono font-bold border border-emerald-800/40">
                {tactical.home_formation}
              </span>
            </div>
            <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-lg border border-slate-800">
              <span className="text-slate-300 font-medium">{awayTeamName}</span>
              <span className="px-2.5 py-1 rounded bg-sky-950 text-sky-300 font-mono font-bold border border-sky-800/40">
                {tactical.away_formation}
              </span>
            </div>
          </div>
        </div>

        {/* Shot Map Breakdown */}
        <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl p-5 space-y-3 shadow-md">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-emerald-950 pb-2">
            <Target className="w-4 h-4" />
            <span>Shot Map & Finishing Locations</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800/70">
            {tactical.shot_map_summary}
          </p>
        </div>

        {/* Passing Networks */}
        <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl p-5 space-y-3 shadow-md">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-emerald-950 pb-2">
            <Share2 className="w-4 h-4" />
            <span>Passing Networks & Combinations</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800/70">
            {tactical.passing_network_summary}
          </p>
        </div>

        {/* Field Dominance */}
        <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl p-5 space-y-3 shadow-md">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold border-b border-emerald-950 pb-2">
            <Compass className="w-4 h-4" />
            <span>Territorial Dominance & Pressure Zones</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800/70">
            {tactical.field_dominance_summary}
          </p>
        </div>
      </div>

      {/* Visualization notes */}
      {tactical.visualization_notes.length > 0 && (
        <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-xs text-slate-400 flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {tactical.visualization_notes.map((note, idx) => (
              <p key={idx} className="leading-relaxed">
                {note}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
