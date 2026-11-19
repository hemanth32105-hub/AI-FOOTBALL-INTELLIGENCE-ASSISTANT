import React from 'react';
import { CalendarDays, Database, Activity } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const MatchCentrePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Match Centre"
        subtitle="Match overview, lineups, high-level tactical game summaries and official telemetry."
        phase="Phase 3 Target"
        icon={<CalendarDays className="w-6 h-6" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card pitchAccent title="Match Telemetry Engine" subtitle="Data Pipeline Integration">
          <div className="space-y-3">
            <p className="text-xs text-slate-400 leading-relaxed">
              Will ingest official StatsBomb Open Data match events, team rosters, formations, and official referee timing.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Badge variant="green" size="sm">StatsBomb Event API</Badge>
              <Badge variant="gray" size="sm">No Mock Data</Badge>
            </div>
          </div>
        </Card>

        <Card title="Lineup & Formations" subtitle="Tactical Starting XI">
          <div className="space-y-3">
            <p className="text-xs text-slate-400 leading-relaxed">
              Will render verified starting lineups, substitute benchmarks, tactical manager notes, and dynamic formation transitions.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <Badge variant="blue" size="sm">Dynamic 4-3-3 / 3-5-2</Badge>
            </div>
          </div>
        </Card>

        <Card title="Match Status" subtitle="Integration Readiness">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <Activity className="w-4 h-4" />
              <span>Foundation Active (Phase 1)</span>
            </div>
            <p className="text-xs text-slate-400">
              Awaiting data ingestion layer (Phase 2) before loading live match selection and telemetry feed.
            </p>
          </div>
        </Card>
      </div>

      <Card className="border-dashed border-emerald-900/50">
        <div className="text-center py-12 space-y-3">
          <Database className="w-10 h-10 text-emerald-500/40 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">
            Awaiting Match Data Connection
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            This module is cleanly scaffolded and strictly adheres to the zero-fake-data policy. Real match selectors will activate upon completion of the Phase 2 StatsBomb ingestion pipeline.
          </p>
        </div>
      </Card>
    </div>
  );
};
