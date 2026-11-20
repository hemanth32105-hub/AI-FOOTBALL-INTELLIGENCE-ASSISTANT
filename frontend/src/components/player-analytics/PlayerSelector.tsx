import React, { useState, useMemo } from 'react';
import { Search, Shield, UserCheck, Clock } from 'lucide-react';
import type { PlayerParticipation } from '../../types/playerAnalytics';

interface PlayerSelectorProps {
  homeTeamName: string;
  awayTeamName: string;
  homePlayers: PlayerParticipation[];
  awayPlayers: PlayerParticipation[];
  selectedPlayerId: number | null;
  onSelectPlayer: (player: PlayerParticipation) => void;
}

export const PlayerSelector: React.FC<PlayerSelectorProps> = ({
  homeTeamName,
  awayTeamName,
  homePlayers,
  awayPlayers,
  selectedPlayerId,
  onSelectPlayer,
}) => {
  const [activeTeamTab, setActiveTeamTab] = useState<'home' | 'away'>('home');
  const [searchQuery, setSearchQuery] = useState('');

  const currentSquad = activeTeamTab === 'home' ? homePlayers : awayPlayers;
  const currentTeamName = activeTeamTab === 'home' ? homeTeamName : awayTeamName;

  // Filter players by search query
  const filteredSquad = useMemo(() => {
    if (!searchQuery.trim()) return currentSquad;
    const query = searchQuery.toLowerCase().trim();
    return currentSquad.filter((p) => {
      const matchName = p.player_name.toLowerCase().includes(query);
      const matchNick = p.player_nickname?.toLowerCase().includes(query);
      const matchJersey = p.jersey_number?.toString() === query;
      const matchPos = p.position_name?.toLowerCase().includes(query);
      return matchName || matchNick || matchJersey || matchPos;
    });
  }, [currentSquad, searchQuery]);

  // Group by appearance category
  const starters = useMemo(() => filteredSquad.filter((p) => p.is_starter), [filteredSquad]);
  const usedSubs = useMemo(
    () => filteredSquad.filter((p) => !p.is_starter && p.appearance_status === 'SUBSTITUTE_USED'),
    [filteredSquad]
  );
  const unusedSubs = useMemo(
    () => filteredSquad.filter((p) => p.appearance_status === 'UNUSED_SUBSTITUTE'),
    [filteredSquad]
  );

  const renderPlayerItem = (player: PlayerParticipation) => {
    const isSelected = selectedPlayerId === player.player_id;
    const isGK = player.role === 'goalkeeper';

    return (
      <button
        key={player.player_id}
        onClick={() => onSelectPlayer(player)}
        className={`w-full text-left px-3 py-2.5 rounded-lg border transition-all flex items-center justify-between group ${
          isSelected
            ? 'bg-indigo-600/20 border-indigo-500/80 text-white shadow-sm shadow-indigo-500/10'
            : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:bg-slate-800/60 hover:border-slate-700'
        }`}
      >
        <div className="flex items-center space-x-2.5 min-w-0">
          {/* Jersey Badge */}
          <span
            className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-mono font-bold flex-shrink-0 ${
              isSelected
                ? 'bg-indigo-500 text-white'
                : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700 group-hover:text-slate-200'
            }`}
          >
            {player.jersey_number ?? '-'}
          </span>

          {/* Name & Position */}
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate group-hover:text-white flex items-center space-x-1.5">
              <span>{player.player_nickname || player.player_name}</span>
              {isGK && (
                <Shield className="w-3 h-3 text-amber-400 flex-shrink-0" />
              )}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {player.position_name || player.role}
            </div>
          </div>
        </div>

        {/* Minutes / Event badge */}
        <div className="text-right flex-shrink-0 pl-2">
          {player.minutes_played > 0 ? (
            <div className="flex items-center space-x-1 text-[11px] font-mono font-medium text-slate-400">
              <Clock className="w-3 h-3 text-slate-500" />
              <span>{player.minutes_played}'</span>
            </div>
          ) : (
            <span className="text-[10px] text-slate-600 italic">Unused</span>
          )}
          {player.event_count > 0 && (
            <div className="text-[9px] text-slate-500">
              {player.event_count} ev
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-full space-y-4">
      {/* Team Toggle Header */}
      <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
        <button
          onClick={() => {
            setActiveTeamTab('home');
            setSearchQuery('');
          }}
          className={`flex-1 py-1.5 px-2 rounded-md text-xs font-semibold transition-colors truncate ${
            activeTeamTab === 'home'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {homeTeamName}
        </button>
        <button
          onClick={() => {
            setActiveTeamTab('away');
            setSearchQuery('');
          }}
          className={`flex-1 py-1.5 px-2 rounded-md text-xs font-semibold transition-colors truncate ${
            activeTeamTab === 'away'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {awayTeamName}
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${currentTeamName} squad...`}
          className="w-full bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-500 text-xs rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>

      {/* Squad Player Lists */}
      <div className="space-y-4 overflow-y-auto max-h-[600px] pr-1">
        {/* Starters Section */}
        {starters.length > 0 && (
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">
              <span className="flex items-center space-x-1">
                <UserCheck className="w-3 h-3 text-emerald-400" />
                <span>Starting XI ({starters.length})</span>
              </span>
            </div>
            <div className="space-y-1.5">
              {starters.map(renderPlayerItem)}
            </div>
          </div>
        )}

        {/* Used Substitutes Section */}
        {usedSubs.length > 0 && (
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">
              <span className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-amber-400" />
                <span>Used Substitutes ({usedSubs.length})</span>
              </span>
            </div>
            <div className="space-y-1.5">
              {usedSubs.map(renderPlayerItem)}
            </div>
          </div>
        )}

        {/* Unused Substitutes Section */}
        {unusedSubs.length > 0 && (
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">
              <span>Bench ({unusedSubs.length})</span>
            </div>
            <div className="space-y-1.5 opacity-75">
              {unusedSubs.map(renderPlayerItem)}
            </div>
          </div>
        )}

        {filteredSquad.length === 0 && (
          <div className="text-center py-6 text-xs text-slate-500">
            No players found matching "{searchQuery}"
          </div>
        )}
      </div>
    </div>
  );
};
