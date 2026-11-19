import React from 'react';
import { Database, CheckCircle2, Clock, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import type { MatchAvailabilityInfo, ResourceStatus } from '../../types/api';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

interface MatchAvailabilityProps {
  availability: MatchAvailabilityInfo | null;
  loading?: boolean;
  error?: string | null;
}

const statusConfig: Record<
  ResourceStatus,
  { label: string; variant: 'green' | 'blue' | 'yellow' | 'red' | 'gray'; icon: any; desc: string }
> = {
  AVAILABLE: {
    label: 'Available',
    variant: 'green',
    icon: CheckCircle2,
    desc: 'Cached and validated in local raw repository',
  },
  NOT_DOWNLOADED: {
    label: 'Not Cached',
    variant: 'yellow',
    icon: Clock,
    desc: 'Available upstream on StatsBomb Open Data; not yet cached locally',
  },
  NOT_PROVIDED: {
    label: 'Not Provided',
    variant: 'gray',
    icon: XCircle,
    desc: 'Explicitly omitted by StatsBomb for this historical match',
  },
  FAILED: {
    label: 'Failed',
    variant: 'red',
    icon: AlertCircle,
    desc: 'Upstream retrieval encountered a network or schema error',
  },
};

export const MatchAvailability: React.FC<MatchAvailabilityProps> = ({
  availability,
  loading = false,
  error = null,
}) => {
  if (loading) {
    return (
      <Card title="Data Availability Audit" subtitle="Inspecting repository status...">
        <div className="py-4 text-center text-xs text-amber-400 font-mono flex items-center justify-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          Querying resource availability...
        </div>
      </Card>
    );
  }

  if (error || !availability) {
    return (
      <Card title="Data Availability Audit" subtitle="Resource Integrity Status">
        <p className="text-xs text-slate-400 py-4 text-center">
          {error || 'Data availability summary could not be retrieved.'}
        </p>
      </Card>
    );
  }

  const resources = [
    { name: 'Match Metadata', status: availability.metadata, key: 'metadata' },
    { name: 'Event Telemetry', status: availability.events, key: 'events' },
    { name: 'Squad Lineups', status: availability.lineups, key: 'lineups' },
    { name: '360 Freeze Frames', status: availability.three_sixty, key: 'three_sixty' },
  ];

  return (
    <Card
      title="Data Availability & Telemetry Audit"
      subtitle="Verification status across StatsBomb Open Data sources"
      action={
        availability.retrieved_at && (
          <span className="text-[11px] font-mono text-slate-500">
            Last Checked: {new Date(availability.retrieved_at).toLocaleTimeString()}
          </span>
        )
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
        {resources.map((res) => {
          const cfg = statusConfig[res.status] || statusConfig.NOT_PROVIDED;
          const Icon = cfg.icon;

          return (
            <div
              key={res.key}
              className="p-3.5 rounded-xl bg-[#070c09] border border-emerald-950/60 flex flex-col justify-between space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">{res.name}</span>
                <Badge variant={cfg.variant} size="sm">
                  <span className="flex items-center gap-1 font-mono">
                    <Icon className="w-3 h-3" />
                    {cfg.label}
                  </span>
                </Badge>
              </div>

              <p className="text-[11px] text-slate-400 leading-snug">
                {cfg.desc}
              </p>
            </div>
          );
        })}
      </div>

      {availability.notes && (
        <div className="mt-4 pt-3 border-t border-emerald-950/40 text-[11px] text-slate-400 font-mono flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Audit diagnostics: {availability.notes}</span>
        </div>
      )}
    </Card>
  );
};
