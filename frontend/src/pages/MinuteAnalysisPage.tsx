import React from 'react';
import { Clock3, Gauge } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const MinuteAnalysisPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Minute-by-Minute Analysis"
        subtitle="Granular timeline telemetry, momentum swings, tactical event clustering, and phase shift breakdowns."
        phase="Phase 7 Target"
        icon={<Clock3 className="w-6 h-6" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card pitchAccent title="Momentum Index" subtitle="Match Narrative Arc">
          <p className="text-xs text-slate-400">
            Real-time pressure wave indicator derived from sequential possession duration, dangerous passes, and entries into the final third.
          </p>
          <div className="mt-4">
            <Badge variant="green" size="sm">Dynamic Wave Metric</Badge>
          </div>
        </Card>

        <Card title="Interval Event Chunks" subtitle="60s Granularity">
          <p className="text-xs text-slate-400">
            Chronological aggregation grouping match actions into 1-minute and 5-minute tactical segments for fast narrative scanning.
          </p>
          <div className="mt-4">
            <Badge variant="blue" size="sm">Time-Series Aggregation</Badge>
          </div>
        </Card>

        <Card title="Tactical Substitution Shifts" subtitle="Before/After Impact">
          <p className="text-xs text-slate-400">
            Comparative analysis of team territorial control and shot concession pre- and post-managerial tactical substitutions.
          </p>
          <div className="mt-4">
            <Badge variant="yellow" size="sm">Managerial Impact</Badge>
          </div>
        </Card>
      </div>

      <Card className="border-dashed border-emerald-900/50">
        <div className="text-center py-12 space-y-3">
          <Gauge className="w-10 h-10 text-emerald-500/40 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">
            Temporal Breakdown Ready for Stream Engine
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Minute-by-minute parser will segment live and cached match events into granular query slices in Phase 7.
          </p>
        </div>
      </Card>
    </div>
  );
};
