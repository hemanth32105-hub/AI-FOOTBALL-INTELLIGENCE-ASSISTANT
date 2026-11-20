import React from 'react';
import { Database, ShieldCheck, MapPin } from 'lucide-react';
import type { DataCoverageSummary } from '../../types/teamAnalytics';

interface DataCoveragePanelProps {
  coverage: DataCoverageSummary;
  notes?: string[];
}

export const DataCoveragePanel: React.FC<DataCoveragePanelProps> = ({ coverage, notes }) => {
  return (
    <div className="p-6 rounded-xl bg-slate-900/80 border border-emerald-950/40 shadow-xl backdrop-blur-sm space-y-5">
      <div className="flex items-center gap-2 border-b border-emerald-950/40 pb-4">
        <div className="p-1.5 rounded-lg bg-emerald-950/50 text-emerald-400">
          <Database className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-100">Data Coverage & Mathematical Provenance</h3>
          <p className="text-xs text-slate-400">Source integrity, spatial coordinate specifications, and calculation constraints</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Events */}
        <div className="p-4 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Event Sample Size</div>
          <div className="text-xl font-mono font-bold text-slate-100">
            {coverage.total_events.toLocaleString()}
          </div>
          <div className="text-xs text-slate-400">
            {coverage.events_with_team.toLocaleString()} assigned to active teams
          </div>
        </div>

        {/* Spatial Coverage */}
        <div className="p-4 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Spatial Coverage</div>
          <div className="text-xl font-mono font-bold text-emerald-400 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-400" />
            {coverage.location_coverage_pct}%
          </div>
          <div className="text-xs text-slate-400">
            {coverage.events_with_location.toLocaleString()} geo-referenced events
          </div>
        </div>

        {/* Coordinate System */}
        <div className="p-4 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Coordinate Grid</div>
          <div className="text-xs font-mono font-bold text-sky-400">
            {coverage.coordinate_reference}
          </div>
          <div className="text-[11px] text-slate-400 leading-tight">
            Continuous unitless pitch reference; acting team attacks left-to-right (0 &rarr; 120).
          </div>
        </div>
      </div>

      {/* Analytical Notes and Caveats */}
      {notes && notes.length > 0 && (
        <div className="p-4 rounded-lg bg-slate-950/40 border border-slate-800/60 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Analytical Framework Notes</span>
          </div>
          <ul className="space-y-1 text-xs text-slate-400 list-disc list-inside">
            {notes.map((note, idx) => (
              <li key={idx} className="leading-relaxed">
                {note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
