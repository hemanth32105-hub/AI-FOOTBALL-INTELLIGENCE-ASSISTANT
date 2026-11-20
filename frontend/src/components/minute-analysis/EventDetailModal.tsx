import React from 'react';
import type { MinuteEventOut } from '../../types/minuteAnalysis';
import { X, MapPin, User } from 'lucide-react';

interface EventDetailModalProps {
  event: MinuteEventOut | null;
  onClose: () => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  onClose,
}) => {
  if (!event) return null;

  // Coordinate mapping for [0, 120] x [0, 80] StatsBomb pitch
  const x = event.location ? event.location[0] : null;
  const y = event.location ? event.location[1] : null;

  // Percentage on pitch: left = (x / 120) * 100, top = (y / 80) * 100
  const pitchLeft = x !== null ? Math.min(100, Math.max(0, (x / 120) * 100)) : null;
  const pitchTop = y !== null ? Math.min(100, Math.max(0, (y / 80) * 100)) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-950/80 border border-emerald-500/40 text-emerald-300">
                {event.clock.display_time}
              </span>
              <span className="text-xs text-slate-400">
                Period {event.period} • {event.timestamp}
              </span>
              {event.importance.is_important && (
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-950/70 border border-amber-500/40 text-amber-300">
                  {event.importance.badge_label || 'Key Event'}
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-slate-100">
              {event.event_type} {event.event_outcome ? `(${event.event_outcome})` : ''}
            </h3>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>{event.player_name || 'Team Action'}</span>
              <span className="text-slate-500">•</span>
              <span className="text-emerald-400">{event.team_name}</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Natural Language Description */}
        <div className="p-3 rounded-lg bg-slate-800/60 border border-slate-700/60 text-xs text-slate-200 space-y-1">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
            Verified Event Summary
          </span>
          <p>{event.description}</p>
        </div>

        {/* Spatial Pitch Preview */}
        {pitchLeft !== null && pitchTop !== null ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1 font-semibold">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Pitch Location [{x?.toFixed(1)}, {y?.toFixed(1)}]
              </span>
              <span>Attacking Direction ➔</span>
            </div>

            {/* Pitch Container */}
            <div className="relative w-full h-36 rounded-lg bg-[#0e3a1f] border-2 border-emerald-800/80 overflow-hidden shadow-inner">
              {/* Pitch markings */}
              <div className="absolute inset-0 flex">
                <div className="w-1/2 h-full border-r border-emerald-600/40" />
                <div className="w-1/2 h-full" />
              </div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-emerald-600/40" />

              {/* Penalty boxes */}
              <div className="absolute top-1/4 left-0 w-12 h-18 border border-l-0 border-emerald-600/40" />
              <div className="absolute top-1/4 right-0 w-12 h-18 border border-r-0 border-emerald-600/40" />

              {/* Event Marker */}
              <div
                className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 border-2 border-white shadow-lg animate-pulse"
                style={{
                  left: `${pitchLeft}%`,
                  top: `${pitchTop}%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-slate-800/30 text-center text-xs text-slate-500">
            No pitch coordinates recorded for this event
          </div>
        )}

        {/* Technical Details Grid */}
        {Object.keys(event.details).length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Technical Attributes
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(event.details).map(([k, v]) => {
                if (v === null || v === undefined) return null;
                const formattedVal =
                  typeof v === 'number'
                    ? v.toFixed(2)
                    : typeof v === 'boolean'
                    ? v ? 'Yes' : 'No'
                    : String(v);

                return (
                  <div
                    key={k}
                    className="p-2 rounded bg-slate-800/50 border border-slate-700/50 flex justify-between items-center"
                  >
                    <span className="text-slate-400 capitalize">{k.replace('_', ' ')}:</span>
                    <span className="font-semibold text-slate-200">{formattedVal}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer info */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800">
          <span>Event Index: #{event.index}</span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
            StatsBomb UUID: {event.id.slice(0, 8)}...
          </span>
        </div>
      </div>
    </div>
  );
};
