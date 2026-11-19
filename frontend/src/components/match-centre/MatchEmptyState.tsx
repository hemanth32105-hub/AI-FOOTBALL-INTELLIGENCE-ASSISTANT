import React from 'react';
import { Shield, ArrowUpCircle, CheckCircle2 } from 'lucide-react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

interface MatchEmptyStateProps {
  onQuickSelectExample?: () => void;
  hasExampleMatch?: boolean;
}

export const MatchEmptyState: React.FC<MatchEmptyStateProps> = ({
  onQuickSelectExample,
  hasExampleMatch,
}) => {
  return (
    <Card className="border-dashed border-emerald-900/60 bg-[#09100d]/80 py-12 px-6">
      <div className="max-w-2xl mx-auto text-center space-y-6">
        <div className="inline-flex p-4 rounded-2xl bg-emerald-950/40 border border-emerald-800/40 text-emerald-400">
          <Shield className="w-12 h-12" />
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-bold text-slate-100 tracking-wide">
            Select a Match to Open the Match Centre
          </h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Choose a competition, season, and match from the cascading selectors above.
            Every metric, lineup, and timeline event is dynamically rendered from verified StatsBomb Open Data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 text-left">
          <div className="p-4 rounded-lg bg-[#070c09] border border-emerald-950/60 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              <span>1. Competition</span>
            </div>
            <p className="text-xs text-slate-400">
              Select international tournaments (FIFA World Cup) or top domestic leagues.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#070c09] border border-emerald-950/60 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              <span>2. Season</span>
            </div>
            <p className="text-xs text-slate-400">
              Filter available tournament editions and seasons with verified event telemetry.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#070c09] border border-emerald-950/60 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              <span>3. Match</span>
            </div>
            <p className="text-xs text-slate-400">
              Pick a match or filter by team name. Instant telemetry and lineups will populate.
            </p>
          </div>
        </div>

        {hasExampleMatch && onQuickSelectExample && (
          <div className="pt-4 border-t border-emerald-950/40">
            <button
              onClick={onQuickSelectExample}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs tracking-wider uppercase transition shadow-lg shadow-emerald-900/30 cursor-pointer"
            >
              <ArrowUpCircle className="w-4 h-4" />
              Load Verified Match: Canada vs Morocco (World Cup 2022)
            </button>
          </div>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <Badge variant="green" size="sm">StatsBomb Open Data</Badge>
          <Badge variant="blue" size="sm">Zero Mock Data</Badge>
          <Badge variant="gray" size="sm">Atomic Cached</Badge>
        </div>
      </div>
    </Card>
  );
};
