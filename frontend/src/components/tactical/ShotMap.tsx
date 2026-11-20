import React, { useState, useMemo } from 'react';
import type { ShotMapOut, ShotMarkerData } from '../../types/tactical';
import { TacticalPitch } from './TacticalPitch';
import { ShotMarker } from './ShotMarker';
import { ShotDetailPanel } from './ShotDetailPanel';

interface ShotMapProps {
  data: ShotMapOut;
  homeTeamName: string;
  awayTeamName: string;
  homeTeamId: number;
  awayTeamId: number;
}

export const ShotMap: React.FC<ShotMapProps> = ({
  data,
  homeTeamName,
  awayTeamName,
  homeTeamId,
  awayTeamId,
}) => {
  const [selectedTeam, setSelectedTeam] = useState<'both' | 'home' | 'away'>('both');
  const [selectedPeriod, setSelectedPeriod] = useState<number | 'all'>('all');
  const [selectedOutcome, setSelectedOutcome] = useState<string>('all');
  const [includeShootout, setIncludeShootout] = useState<boolean>(false);
  const [hoveredShot, setHoveredShot] = useState<ShotMarkerData | null>(null);
  const [selectedShot, setSelectedShot] = useState<ShotMarkerData | null>(null);

  // Filter shots based on active controls
  const filteredShots = useMemo(() => {
    return data.shots.filter((shot) => {
      // Team filter
      if (selectedTeam === 'home' && shot.team_id !== homeTeamId) return false;
      if (selectedTeam === 'away' && shot.team_id !== awayTeamId) return false;

      // Period filter
      if (selectedPeriod !== 'all' && shot.period !== selectedPeriod) return false;

      // Shootout exclusion if not specifically requested
      if (!includeShootout && selectedPeriod !== 5 && shot.period === 5) return false;

      // Outcome filter
      if (selectedOutcome === 'goals' && !shot.is_goal) return false;
      if (selectedOutcome === 'on_target' && !['Goal', 'Saved', 'Saved to Post'].includes(shot.outcome)) return false;
      if (selectedOutcome === 'blocked' && shot.outcome !== 'Blocked') return false;
      if (selectedOutcome === 'off_target' && ['Goal', 'Saved', 'Saved to Post', 'Blocked'].includes(shot.outcome)) return false;

      return true;
    });
  }, [data.shots, selectedTeam, selectedPeriod, selectedOutcome, includeShootout, homeTeamId, awayTeamId]);

  // Dynamic summary metrics
  const summary = useMemo(() => {
    const total = filteredShots.length;
    const goals = filteredShots.filter((s) => s.is_goal).length;
    const totalXg = filteredShots.reduce((acc, s) => acc + s.xg, 0);
    const onTarget = filteredShots.filter((s) => ['Goal', 'Saved', 'Saved to Post'].includes(s.outcome)).length;
    const conversion = total > 0 ? (goals / total) * 100 : 0;
    const accuracy = total > 0 ? (onTarget / total) * 100 : 0;

    return {
      total,
      goals,
      totalXg: totalXg.toFixed(2),
      avgXg: total > 0 ? (totalXg / total).toFixed(3) : '0.000',
      onTarget,
      conversion: conversion.toFixed(1),
      accuracy: accuracy.toFixed(1),
    };
  }, [filteredShots]);

  const activeShot = hoveredShot || selectedShot;

  return (
    <div className="space-y-6">
      {/* Filter and Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Team Perspective Toggle */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Team:</span>
          <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              onClick={() => setSelectedTeam('both')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                selectedTeam === 'both' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Both Teams
            </button>
            <button
              onClick={() => setSelectedTeam('home')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                selectedTeam === 'home' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {homeTeamName}
            </button>
            <button
              onClick={() => setSelectedTeam('away')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                selectedTeam === 'away' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {awayTeamName}
            </button>
          </div>
        </div>

        {/* Period Selector */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Period:</span>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Match Periods</option>
            <option value={1}>1st Half</option>
            <option value={2}>2nd Half</option>
            <option value={3}>Extra Time 1</option>
            <option value={4}>Extra Time 2</option>
            <option value={5}>Penalty Shootout</option>
          </select>
        </div>

        {/* Outcome Filter */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Outcome:</span>
          <select
            value={selectedOutcome}
            onChange={(e) => setSelectedOutcome(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Shots</option>
            <option value="goals">Goals Only ⚽</option>
            <option value="on_target">On Target</option>
            <option value="blocked">Blocked</option>
            <option value="off_target">Off Target</option>
          </select>
        </div>

        {/* Shootout Checkbox */}
        <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer">
          <input
            type="checkbox"
            checked={includeShootout}
            onChange={(e) => setIncludeShootout(e.target.checked)}
            className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-0"
          />
          <span>Include Shootouts</span>
        </label>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Total Shots</span>
          <span className="text-xl font-bold font-mono text-white mt-1 block">{summary.total}</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Goals Scored</span>
          <span className="text-xl font-bold font-mono text-emerald-400 mt-1 block">{summary.goals}</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Cumulative xG</span>
          <span className="text-xl font-bold font-mono text-indigo-400 mt-1 block">{summary.totalXg}</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Avg xG / Shot</span>
          <span className="text-xl font-bold font-mono text-sky-400 mt-1 block">{summary.avgXg}</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Accuracy %</span>
          <span className="text-xl font-bold font-mono text-amber-400 mt-1 block">{summary.accuracy}%</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Conversion %</span>
          <span className="text-xl font-bold font-mono text-emerald-300 mt-1 block">{summary.conversion}%</span>
        </div>
      </div>

      {/* Main Pitch and Inspection Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Tactical Pitch Visualizer (Takes 2 cols on desktop) */}
        <div className="lg:col-span-2">
          <TacticalPitch
            title={`${selectedTeam === 'both' ? 'Both Teams' : selectedTeam === 'home' ? homeTeamName : awayTeamName} Shot Map`}
            subtitle="Markers scaled by Expected Goals (xG). Attacking Left-to-Right."
            theme="tactical"
          >
            {/* Legend inside SVG bottom left */}
            <g transform="translate(4, 73)" opacity={0.85} fontSize="3" fontFamily="sans-serif">
              <circle cx={0} cy={0} r={1.8} fill="#10b981" />
              <text x={3} y={1} fill="#e2e8f0">Goal</text>

              <circle cx={14} cy={0} r={1.8} fill="#38bdf8" />
              <text x={17} y={1} fill="#e2e8f0">Saved</text>

              <circle cx={29} cy={0} r={1.8} fill="#f97316" />
              <text x={32} y={1} fill="#e2e8f0">Blocked</text>

              <circle cx={47} cy={0} r={1.8} fill="#f43f5e" />
              <text x={50} y={1} fill="#e2e8f0">Off Target</text>
            </g>

            {/* Plotted Shots */}
            {filteredShots.map((shot) => (
              <ShotMarker
                key={shot.id}
                shot={shot}
                isSelected={selectedShot?.id === shot.id}
                isHovered={hoveredShot?.id === shot.id}
                onSelect={(s) => setSelectedShot(selectedShot?.id === s.id ? null : s)}
                onHover={setHoveredShot}
              />
            ))}
          </TacticalPitch>
        </div>

        {/* Side Panel: Inspector & Shot Feed */}
        <div className="space-y-4">
          <ShotDetailPanel
            shot={activeShot}
            onClose={() => {
              setSelectedShot(null);
              setHoveredShot(null);
            }}
          />

          {/* Shot Chronological List */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
              <span>Shots List ({filteredShots.length})</span>
              <span className="text-[10px] text-slate-500 font-normal">Click to highlight</span>
            </h4>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredShots.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No shots match current filter criteria.</p>
              ) : (
                filteredShots.map((s) => {
                  const isCurActive = activeShot?.id === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setSelectedShot(selectedShot?.id === s.id ? null : s)}
                      onMouseEnter={() => setHoveredShot(s)}
                      onMouseLeave={() => setHoveredShot(null)}
                      className={`flex items-center justify-between p-2 rounded-lg cursor-pointer text-xs border transition ${
                        isCurActive
                          ? 'bg-slate-800 border-indigo-500 text-white'
                          : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-slate-400 text-[11px] w-8">
                          {s.minute}'
                        </span>
                        <div>
                          <p className="font-semibold">{s.player_name || 'Unknown'}</p>
                          <p className="text-[10px] text-slate-400">{s.team_name} • {s.outcome}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-mono font-bold text-emerald-400">{s.xg.toFixed(2)}</span>
                        <span className="text-[10px] text-slate-500 block">xG</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
