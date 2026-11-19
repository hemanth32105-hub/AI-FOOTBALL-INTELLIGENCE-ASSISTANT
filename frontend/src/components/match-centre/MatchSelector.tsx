import React, { useState, useMemo } from 'react';
import { Search, ArrowUpDown, ChevronDown, Check, Zap, RefreshCw, Radio } from 'lucide-react';
import type { MatchInfo } from '../../types/api';

interface MatchSelectorProps {
  matches: MatchInfo[];
  selectedMatchId: number | null;
  onSelectMatch: (matchId: number) => void;
  loading?: boolean;
  disabled?: boolean;
}

type SortOption = 'newest' | 'oldest' | 'team';

export const MatchSelector: React.FC<MatchSelectorProps> = ({
  matches,
  selectedMatchId,
  onSelectMatch,
  loading = false,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const filteredAndSortedMatches = useMemo(() => {
    let result = [...matches];

    // Filter by search term (team names, match date, or match ID)
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      result = result.filter(
        (m) =>
          m.home_team.team_name.toLowerCase().includes(q) ||
          m.away_team.team_name.toLowerCase().includes(q) ||
          m.match_date.includes(q) ||
          String(m.match_id).includes(q)
      );
    }

    // Sort matches
    result.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.match_date).getTime() - new Date(a.match_date).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.match_date).getTime() - new Date(b.match_date).getTime();
      }
      if (sortBy === 'team') {
        return a.home_team.team_name.localeCompare(b.home_team.team_name);
      }
      return 0;
    });

    return result;
  }, [matches, searchTerm, sortBy]);

  const activeMatch = useMemo(
    () => matches.find((m) => m.match_id === selectedMatchId) || null,
    [matches, selectedMatchId]
  );

  return (
    <div className="relative flex-1 min-w-[260px]">
      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
        <Radio className="w-3.5 h-3.5 text-emerald-400" />
        <span>Match</span>
        {matches.length > 0 && (
          <span className="text-[10px] text-slate-500 font-mono">({matches.length} available)</span>
        )}
      </label>

      {/* Selector Button */}
      <button
        type="button"
        disabled={disabled || loading || matches.length === 0}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between rounded-lg border border-emerald-950/80 bg-[#09110d] px-3.5 py-2.5 text-xs font-medium text-slate-100 shadow-inner focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition text-left"
      >
        <span className="truncate">
          {disabled
            ? 'Choose Competition & Season'
            : loading
            ? 'Loading matches...'
            : activeMatch
            ? `${activeMatch.home_team.team_name} ${
                activeMatch.home_score !== null && activeMatch.home_score !== undefined
                  ? `${activeMatch.home_score} - ${activeMatch.away_score}`
                  : 'vs'
              } ${activeMatch.away_team.team_name} (${activeMatch.match_date})`
            : 'Select Match'}
        </span>
        <div className="flex items-center gap-1.5 ml-2 text-slate-400 shrink-0">
          {loading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
          ) : (
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          )}
        </div>
      </button>

      {/* Dropdown Overlay / Card */}
      {isOpen && !disabled && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-emerald-900/80 bg-[#09110d]/95 backdrop-blur-md shadow-2xl p-3 space-y-2.5 max-h-[420px] flex flex-col">
            {/* Search and Sort Controls */}
            <div className="flex items-center gap-2 pb-2 border-b border-emerald-950/60">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by team or date..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-md bg-[#050907] border border-emerald-950/80 pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                <ArrowUpDown className="w-3 h-3 text-emerald-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-[#050907] border border-emerald-950/80 rounded px-2 py-1 text-xs text-slate-300 focus:outline-none cursor-pointer"
                >
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="team">Team (A-Z)</option>
                </select>
              </div>
            </div>

            {/* Match List */}
            <div className="overflow-y-auto space-y-1 flex-1 pr-1 divide-y divide-emerald-950/30">
              {filteredAndSortedMatches.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  No matching games found in this season.
                </div>
              ) : (
                filteredAndSortedMatches.map((m) => {
                  const isSelected = m.match_id === selectedMatchId;
                  const hasScore =
                    m.home_score !== null &&
                    m.home_score !== undefined &&
                    m.away_score !== null &&
                    m.away_score !== undefined;

                  return (
                    <button
                      key={m.match_id}
                      type="button"
                      onClick={() => {
                        onSelectMatch(m.match_id);
                        setIsOpen(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg transition flex items-center justify-between gap-3 text-xs ${
                        isSelected
                          ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-200'
                          : 'hover:bg-emerald-950/30 text-slate-300'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 font-medium">
                          <span className="truncate text-slate-100">{m.home_team.team_name}</span>
                          {hasScore ? (
                            <span className="font-mono text-emerald-400 font-bold px-1.5 py-0.5 bg-emerald-950/80 rounded border border-emerald-800/40 shrink-0">
                              {m.home_score} - {m.away_score}
                            </span>
                          ) : (
                            <span className="text-slate-500 shrink-0 text-[11px]">vs</span>
                          )}
                          <span className="truncate text-slate-100">{m.away_team.team_name}</span>
                        </div>

                        <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                          <span>{m.match_date}</span>
                          {m.competition_stage?.name && (
                            <span>• {m.competition_stage.name}</span>
                          )}
                          <span className="font-mono text-slate-600">ID: {m.match_id}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {m.has_360 && (
                          <span
                            title="360 Freeze Frame Data Available"
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono uppercase bg-sky-950/60 text-sky-400 border border-sky-800/40 rounded"
                          >
                            <Zap className="w-2.5 h-2.5" />
                            360
                          </span>
                        )}
                        {isSelected && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
