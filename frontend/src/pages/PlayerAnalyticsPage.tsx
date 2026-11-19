import React from 'react';
import { UserCheck, Award } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const PlayerAnalyticsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Player Analytics"
        subtitle="Individual player profiles, multi-metric radar charts, shot maps, action heatmaps, and impact indices."
        phase="Phase 6 Target"
        icon={<UserCheck className="w-6 h-6" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card pitchAccent title="Multi-Metric Radar" subtitle="Role-Based Percentiles">
          <p className="text-xs text-slate-400">
            Recharts-powered multi-axis radar charts evaluating passing accuracy, progressive distance, pressures, aerial duels, and defensive interventions.
          </p>
          <div className="mt-4">
            <Badge variant="blue" size="sm">Recharts Radar</Badge>
          </div>
        </Card>

        <Card title="Player Shot Map" subtitle="Shot Telemetry">
          <p className="text-xs text-slate-400">
            Shot outcome markers (goal, saved, blocked, off-target) scaled by xG diameter and shooting angle indicators.
          </p>
          <div className="mt-4">
            <Badge variant="green" size="sm">Shot Coordinates</Badge>
          </div>
        </Card>

        <Card title="Player Action Heatmaps" subtitle="Spatial Influence">
          <p className="text-xs text-slate-400">
            Touches, carries, and defensive actions mapped across specific tactical pitch zones and positional corridors.
          </p>
          <div className="mt-4">
            <Badge variant="yellow" size="sm">Touch Corridors</Badge>
          </div>
        </Card>
      </div>

      <Card className="border-dashed border-emerald-900/50">
        <div className="text-center py-12 space-y-3">
          <Award className="w-10 h-10 text-emerald-500/40 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">
            Player Intelligence Layer Scaffolded
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Player statistics will populate automatically once real match lineups and player IDs are retrieved.
          </p>
        </div>
      </Card>
    </div>
  );
};
