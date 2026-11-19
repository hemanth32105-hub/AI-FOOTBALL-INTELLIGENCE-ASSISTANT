import React from 'react';
import { Compass, Crosshair } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const TacticalVizPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Tactical Visualizations"
        subtitle="High-fidelity Custom SVG pitch, tactical shape animations, progressive ball carries, and defensive blocks."
        phase="Phase 5 Target"
        icon={<Compass className="w-6 h-6" />}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card pitchAccent title="Custom SVG Pitch" subtitle="Exact Coordinate Engine">
          <p className="text-xs text-slate-400">
            Standardized 120 x 80 StatsBomb coordinate mapping with support for horizontal/vertical orientations, 18 spatial zones, and half-spaces.
          </p>
          <div className="mt-4">
            <Badge variant="green" size="sm">120x80 Normalized</Badge>
          </div>
        </Card>

        <Card title="Pass Clusters & Carries" subtitle="Vector Plotting">
          <p className="text-xs text-slate-400">
            Progressive passes into penalty box, progressive carries (&gt;10 coordinate units forward), and directional arrow rendering.
          </p>
          <div className="mt-4">
            <Badge variant="blue" size="sm">Vector Visualizer</Badge>
          </div>
        </Card>

        <Card title="Defensive Density" subtitle="Spatial Heatmaps">
          <p className="text-xs text-slate-400">
            Interceptions, tackles, blocks, recoveries, and tactical compact defensive line visualization.
          </p>
          <div className="mt-4">
            <Badge variant="yellow" size="sm">Kernel Density</Badge>
          </div>
        </Card>
      </div>

      <Card className="border-dashed border-emerald-900/50">
        <div className="text-center py-12 space-y-3">
          <Crosshair className="w-10 h-10 text-emerald-500/40 mx-auto" />
          <h3 className="text-base font-semibold text-slate-200">
            Pitch Component Ready for Geometry Pipeline
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            SVG coordinate transformation module will be integrated in Phase 5 with responsive pitch containers.
          </p>
        </div>
      </Card>
    </div>
  );
};
