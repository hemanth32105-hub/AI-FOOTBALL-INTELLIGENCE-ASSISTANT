import React from 'react';
import { Clock, Goal, AlertOctagon, ArrowLeftRight, Activity, Flag } from 'lucide-react';
import type { ReportTimelineEvent } from '../../types/api';

interface ReportTimelineSectionProps {
  events: ReportTimelineEvent[];
}

export const ReportTimelineSection: React.FC<ReportTimelineSectionProps> = ({ events }) => {
  const getEventIcon = (category?: string, eventType?: string) => {
    const type = (category || eventType || '').toUpperCase();
    if (type.includes('GOAL')) {
      return <Goal className="w-4 h-4 text-emerald-400" />;
    }
    if (type.includes('CARD') || type.includes('RED') || type.includes('YELLOW')) {
      return <AlertOctagon className="w-4 h-4 text-amber-400" />;
    }
    if (type.includes('SUB')) {
      return <ArrowLeftRight className="w-4 h-4 text-sky-400" />;
    }
    if (type.includes('PENALTY')) {
      return <Flag className="w-4 h-4 text-purple-400" />;
    }
    return <Activity className="w-4 h-4 text-slate-400" />;
  };

  return (
    <div id="canonical-timeline" className="space-y-4 scroll-mt-20">
      <div className="flex items-center justify-between border-b border-emerald-950 pb-2">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-emerald-400" />
          <h3 className="text-lg font-bold text-white tracking-tight">
            Canonical Match Timeline
          </h3>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Chronological Event Progression
        </span>
      </div>

      <div className="bg-[#0b1710] border border-emerald-900/40 rounded-xl p-5 shadow-lg">
        {events.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-4 text-center">
            No chronological timeline events recorded for this fixture.
          </p>
        ) : (
          <div className="relative border-l-2 border-emerald-950 ml-4 pl-6 space-y-6">
            {events.map((evt, idx) => (
              <div key={idx} className="relative group">
                {/* Node icon on vertical line */}
                <div className="absolute -left-[35px] top-1 p-1.5 rounded-full bg-slate-900 border border-emerald-800/80 group-hover:border-emerald-500 transition-colors">
                  {getEventIcon(evt.importance_category, evt.event_type)}
                </div>

                <div className="bg-slate-950/70 border border-slate-800/80 group-hover:border-slate-700/80 p-3.5 rounded-lg transition-all space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {/* Canonical Match Clock */}
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-mono font-bold text-xs border border-emerald-700/50">
                        {evt.clock_display}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {evt.team_name}
                      </span>
                      <span className="text-slate-500 text-xs">•</span>
                      <span className="text-xs font-mono text-slate-400 uppercase">
                        {evt.event_type}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-slate-400 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      {evt.period_name}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    {evt.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
