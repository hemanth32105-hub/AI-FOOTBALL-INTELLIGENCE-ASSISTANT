import React, { useState, useMemo } from 'react';
import {
  Filter,
  ArrowRightLeft,
  Flag,
  Crosshair,
  ShieldAlert,
} from 'lucide-react';
import type { EventInfo, MatchInfo } from '../../types/api';
import { formatMatchMinute } from '../../utils/formatters';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

interface MatchTimelineProps {
  events: EventInfo[] | null;
  match: MatchInfo;
  loading?: boolean;
  error?: string | null;
}

type TimelineFilter = 'all' | 'goals' | 'cards' | 'subs';

interface TimelineItem {
  id: string;
  minute: number;
  period: number;
  formattedTime: string;
  category: 'goal' | 'card' | 'sub' | 'whistle';
  eventType: string;
  teamId: number;
  teamName: string;
  isHome: boolean;
  playerName?: string;
  subPlayerName?: string;
  details?: string;
}

export const MatchTimeline: React.FC<MatchTimelineProps> = ({
  events,
  match,
  loading = false,
  error = null,
}) => {
  const [filterType, setFilterType] = useState<TimelineFilter>('all');
  const [teamFilter, setTeamFilter] = useState<'all' | 'home' | 'away'>('all');

  const homeId = match.home_team.team_id;

  const timelineItems: TimelineItem[] = useMemo(() => {
    if (!events) return [];

    const items: TimelineItem[] = [];

    events.forEach((e) => {
      const typeName = e.type.name;
      const tId = e.team.id;
      const tName = e.team.name;
      const isHome = tId === homeId;
      const formattedTime = formatMatchMinute(e.minute, e.period);

      // 1. Goals from Shot
      if (typeName === 'Shot') {
        const outcome = e.shot_details?.outcome?.name;
        if (outcome === 'Goal') {
          const isPenalty = e.shot_details?.type?.name === 'Penalty';
          const xg = e.shot_details?.statsbomb_xg
            ? `(xG: ${Number(e.shot_details.statsbomb_xg).toFixed(2)})`
            : '';
          items.push({
            id: e.id,
            minute: e.minute,
            period: e.period,
            formattedTime,
            category: 'goal',
            eventType: isPenalty ? 'Penalty Goal' : 'Goal',
            teamId: tId,
            teamName: tName,
            isHome,
            playerName: e.player?.name,
            details: isPenalty ? `Penalty scored ${xg}` : xg,
          });
        }
      }

      // 2. Own Goal
      else if (typeName === 'Own Goal For') {
        items.push({
          id: e.id,
          minute: e.minute,
          period: e.period,
          formattedTime,
          category: 'goal',
          eventType: 'Own Goal',
          teamId: tId,
          teamName: tName,
          isHome,
          playerName: e.player?.name || 'Own Goal',
          details: 'Goal awarded in favor of team',
        });
      }

      // 3. Disciplinary Cards from Foul Committed
      else if (typeName === 'Foul Committed') {
        const cardObj = e.foul_committed_details?.card;
        if (cardObj?.name) {
          const cardName = cardObj.name;
          items.push({
            id: e.id,
            minute: e.minute,
            period: e.period,
            formattedTime,
            category: 'card',
            eventType: cardName,
            teamId: tId,
            teamName: tName,
            isHome,
            playerName: e.player?.name,
            details: 'Foul committed card',
          });
        }
      }

      // 4. Disciplinary Cards from Bad Behaviour
      else if (typeName === 'Bad Behaviour') {
        const cardObj = e.raw_event?.bad_behaviour?.card;
        if (cardObj?.name) {
          const cardName = cardObj.name;
          items.push({
            id: e.id,
            minute: e.minute,
            period: e.period,
            formattedTime,
            category: 'card',
            eventType: cardName,
            teamId: tId,
            teamName: tName,
            isHome,
            playerName: e.player?.name,
            details: 'Disciplinary card',
          });
        }
      }

      // 5. Substitutions
      else if (typeName === 'Substitution') {
        const replacement = e.substitution_details?.replacement?.name;
        items.push({
          id: e.id,
          minute: e.minute,
          period: e.period,
          formattedTime,
          category: 'sub',
          eventType: 'Substitution',
          teamId: tId,
          teamName: tName,
          isHome,
          playerName: e.player?.name, // Player off
          subPlayerName: replacement, // Player on
          details: replacement ? `In: ${replacement}` : undefined,
        });
      }

      // 6. Period boundaries
      else if (typeName === 'Half Start') {
        const periodLabels: Record<number, string> = {
          1: 'Kick Off — 1st Half',
          2: 'Kick Off — 2nd Half',
          3: 'Kick Off — Extra Time (1st)',
          4: 'Kick Off — Extra Time (2nd)',
          5: 'Penalty Shootout Started',
        };
        items.push({
          id: e.id,
          minute: e.minute,
          period: e.period,
          formattedTime,
          category: 'whistle',
          eventType: periodLabels[e.period] || `Period ${e.period} Start`,
          teamId: tId,
          teamName: '',
          isHome: false,
        });
      }
    });

    // Chronological order
    items.sort((a, b) => {
      if (a.period !== b.period) return a.period - b.period;
      return a.minute - b.minute;
    });

    return items;
  }, [events, homeId]);

  // Filter items
  const filteredItems = useMemo(() => {
    return timelineItems.filter((item) => {
      // Type filter
      if (filterType === 'goals' && item.category !== 'goal') return false;
      if (filterType === 'cards' && item.category !== 'card') return false;
      if (filterType === 'subs' && item.category !== 'sub') return false;

      // Team filter
      if (teamFilter === 'home' && item.category !== 'whistle' && !item.isHome) return false;
      if (teamFilter === 'away' && item.category !== 'whistle' && item.isHome) return false;

      return true;
    });
  }, [timelineItems, filterType, teamFilter]);

  if (loading) {
    return (
      <Card title="Match Timeline" subtitle="Loading chronological event stream...">
        <div className="py-8 text-center text-xs text-amber-400 font-mono">
          Parsing verified match timeline...
        </div>
      </Card>
    );
  }

  if (error || !events || events.length === 0) {
    return (
      <Card title="Match Timeline" subtitle="Match Chronology">
        <p className="text-xs text-slate-400 py-6 text-center">
          {error || 'No event telemetry available for timeline rendering.'}
        </p>
      </Card>
    );
  }

  return (
    <Card
      pitchAccent
      title="Match Timeline"
      subtitle="Chronological key match events, goals, disciplinary cards and tactical substitutions"
      action={
        <Badge variant="green" size="sm">
          {timelineItems.length} Key Events
        </Badge>
      }
    >
      {/* Filtering Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-emerald-950/60">
        {/* Category Buttons */}
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
          {(['all', 'goals', 'cards', 'subs'] as TimelineFilter[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium uppercase tracking-wider transition cursor-pointer ${
                filterType === type
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-[#060a08] text-slate-400 hover:text-slate-200 border border-emerald-950/80'
              }`}
            >
              {type === 'all' ? 'All Events' : type}
            </button>
          ))}
        </div>

        {/* Team Filter */}
        <div className="flex items-center gap-1 text-xs">
          <span className="text-slate-500 mr-1 text-[11px]">Team:</span>
          {(['all', 'home', 'away'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTeamFilter(t)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition cursor-pointer ${
                teamFilter === t
                  ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-300'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {t === 'all'
                ? 'Both'
                : t === 'home'
                ? match.home_team.team_name
                : match.away_team.team_name}
            </button>
          ))}
        </div>
      </div>

      {/* Chronological Event Stream */}
      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-950/80">
        {filteredItems.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No events match the selected filters.
          </div>
        ) : (
          filteredItems.map((item) => {
            const isHome = item.isHome;

            if (item.category === 'whistle') {
              return (
                <div key={item.id} className="relative flex items-center gap-3 py-1">
                  <div className="absolute -left-6 w-5 h-5 rounded-full bg-slate-900 border border-emerald-800/60 flex items-center justify-center text-slate-400">
                    <Flag className="w-2.5 h-2.5" />
                  </div>
                  <div className="flex-1 px-3 py-1.5 rounded-lg bg-[#070c09] border border-emerald-950/80 flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>{item.eventType}</span>
                    <span className="font-mono text-[11px] text-emerald-400/80">{item.formattedTime}</span>
                  </div>
                </div>
              );
            }

            return (
              <div key={item.id} className="relative flex items-start gap-3">
                {/* Timeline Node Icon */}
                <div
                  className={`absolute -left-6 mt-0.5 w-5 h-5 rounded-full flex items-center justify-center border shadow-sm ${
                    item.category === 'goal'
                      ? 'bg-emerald-950 text-emerald-400 border-emerald-500'
                      : item.category === 'card' && item.eventType === 'Yellow Card'
                      ? 'bg-amber-950 text-amber-400 border-amber-500'
                      : item.category === 'card'
                      ? 'bg-rose-950 text-rose-400 border-rose-500'
                      : 'bg-sky-950 text-sky-400 border-sky-500'
                  }`}
                >
                  {item.category === 'goal' && <Crosshair className="w-2.5 h-2.5" />}
                  {item.category === 'card' && <ShieldAlert className="w-2.5 h-2.5" />}
                  {item.category === 'sub' && <ArrowRightLeft className="w-2.5 h-2.5" />}
                </div>

                {/* Event Content Box */}
                <div
                  className={`flex-1 p-3 rounded-xl border transition ${
                    isHome
                      ? 'bg-[#08120c]/90 border-emerald-950/60 hover:border-emerald-800/60'
                      : 'bg-[#080f14]/90 border-sky-950/60 hover:border-sky-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-emerald-400">
                        {item.formattedTime}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                          item.category === 'goal'
                            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/50'
                            : item.category === 'card' && item.eventType === 'Yellow Card'
                            ? 'bg-amber-950/80 text-amber-300 border-amber-800/50'
                            : item.category === 'card'
                            ? 'bg-rose-950/80 text-rose-300 border-rose-800/50'
                            : 'bg-sky-950/80 text-sky-300 border-sky-800/50'
                        }`}
                      >
                        {item.eventType}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isHome ? 'text-emerald-300' : 'text-sky-300'
                        }`}
                      >
                        {item.teamName}
                      </span>
                    </div>
                  </div>

                  {/* Player & Sub Info */}
                  <div className="mt-1 text-xs">
                    {item.category === 'sub' ? (
                      <div className="flex items-center gap-2 text-slate-300">
                        <span className="text-rose-400">Off: {item.playerName || 'Unknown'}</span>
                        <ArrowRightLeft className="w-3 h-3 text-slate-500" />
                        <span className="text-emerald-400">In: {item.subPlayerName || 'Unknown'}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-slate-200 font-medium">
                        <span>{item.playerName || 'Player'}</span>
                        {item.details && (
                          <span className="text-[11px] font-mono text-slate-400">
                            {item.details}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
};
