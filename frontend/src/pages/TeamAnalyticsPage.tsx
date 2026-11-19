import React from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const TeamAnalyticsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Analytics"
        subtitle="Expected Goals (xG) progression, possession flow, pressing intensity (PPDA), and pass networks."
        phase="Phase 4 Target"
        icon={<BarChart3 className="w-6 h-6" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card pitchAccent title="xG Progression" subtitle="Cumulative Expected Goals">
          <p className="text-xs text-slate-400">
            Algorithmic cumulative shot quality timeline computed from StatsBomb event coordinates and shot attributes.
          </p>
          <div className="mt-4">
            <Badge variant="blue" size="sm">StatsBomb xG Model</Badge>
          </div>
        </Card>

        <Card title="Possession Flow" subtitle="Territorial Tilt">
          <p className="text-xs text-slate-400">
            Deep field final-third possession dominance and spatial phase tracking across 5-minute rolling windows.
          </p>
          <div className="mt-4">
            <Badge variant="green" size="sm">Field Tilt Metric</Badge>
          </div>
        </Card>

        <Card title="Pass Networks" subtitle="Structural Topology">
          <p className="text-xs text-slate-400">
            Node-and-link topological pass volumes, average player recipient coordinates, and central hub centrality.
          </p>
          <div className="mt-4">
            <Badge variant="yellow" size="sm">Network Matrix</Badge>
          </div>
        </Card>

        <Card title="Pressing (PPDA)" subtitle="Defensive Activity">
          <p className="text-xs text-slate-400">
            Opponent passes allowed per defensive action in opponent's defensive and middle third.
          </p>
          <div className="mt-4">
            <Badge variant="gray" size="sm">PPDA Ratio</Badge>
          </div>
        </Card>
      </div>

      <Card className="border-dashed border-emerald-900/50">
        <div className="text-center py-12 space-y-3">
          <TrendingUp className="w-10 h-10 text-emerald-500/40 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">
            Team Metrics Engine Scaffolded
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Ready for algorithmic team computations. No synthetic or estimated values are rendered until validated on verified datasets.
          </p>
        </div>
      </Card>
    </div>
  );
};
