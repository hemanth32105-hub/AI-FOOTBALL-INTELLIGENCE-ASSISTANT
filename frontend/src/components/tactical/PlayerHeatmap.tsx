import React, { useState } from 'react';
import type { HeatmapOut, HeatmapCell, HeatmapCategory, FormationPlayerPosition, SubstitutePlayerData } from '../../types/tactical';
import { TacticalPitch } from './TacticalPitch';

interface PlayerHeatmapProps {
  data: HeatmapOut;
  starters: FormationPlayerPosition[];
  substitutes: SubstitutePlayerData[];
  teamName: string;
  selectedPlayerId?: number | null;
  onSelectPlayer: (playerId: number) => void;
  activeCategory: HeatmapCategory;
  onCategoryChange: (category: HeatmapCategory) => void;
}

export const PlayerHeatmap: React.FC<PlayerHeatmapProps> = ({
  data,
  starters,
  substitutes,
  teamName,
  selectedPlayerId,
  onSelectPlayer,
  activeCategory,
  onCategoryChange,
}) => {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const getCellFill = (density: number) => {
    if (density === 0) return 'transparent';
    if (density < 0.20) return 'rgba(56, 189, 248, 0.30)'; // Sky 400
    if (density < 0.45) return 'rgba(20, 184, 166, 0.50)'; // Teal 500
    if (density < 0.70) return 'rgba(234, 179, 8, 0.70)';  // Yellow 500
    if (density < 0.90) return 'rgba(249, 115, 22, 0.85)'; // Orange 500
    return 'rgba(239, 68, 68, 0.95)';                      // Red 500
  };

  const categories: Array<{ id: HeatmapCategory; label: string }> = [
    { id: 'all', label: 'All Actions' },
    { id: 'passes', label: 'Passes' },
    { id: 'carries', label: 'Carries & Dribbles' },
    { id: 'shots', label: 'Shots' },
    { id: 'defensive', label: 'Defensive Actions' },
  ];

  return (
    <div className="space-y-6">
      {/* Player and Category Selection Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Player Dropdown */}
        <div className="flex items-center space-x-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Select Player:</span>
          <select
            value={selectedPlayerId || ''}
            onChange={(e) => onSelectPlayer(Number(e.target.value))}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 font-medium"
          >
            <optgroup label={`${teamName} — Starters`}>
              {starters.map((p) => (
                <option key={p.player_id} value={p.player_id}>
                  #{p.jersey_number ?? '-'} {p.player_name} ({p.position_name ?? 'Player'})
                </option>
              ))}
            </optgroup>
            {substitutes.length > 0 && (
              <optgroup label={`${teamName} — Substitutes`}>
                {substitutes.map((p) => (
                  <option key={p.player_id} value={p.player_id}>
                    #{p.jersey_number ?? '-'} {p.player_name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-2">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => onCategoryChange(c.id)}
              className={`px-3 py-1 text-xs rounded-lg transition border ${
                activeCategory === c.id
                  ? 'bg-indigo-600 border-indigo-500 text-white font-semibold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Pitch View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="lg:col-span-3">
          <TacticalPitch
            title={`${data.player_name || 'Player'} Event Heatmap (${teamName})`}
            subtitle="Recorded on-ball action locations. Attacking Left-to-Right."
            theme="tactical"
          >
            {data.cells.map((cell) => {
              const isHovered =
                hoveredCell?.x_bin === cell.x_bin && hoveredCell?.y_bin === cell.y_bin;
              const fill = getCellFill(cell.density);

              return (
                <g key={`${cell.x_bin}-${cell.y_bin}`}>
                  <rect
                    x={cell.x_min}
                    y={cell.y_min}
                    width={data.cell_width}
                    height={data.cell_height}
                    fill={fill}
                    stroke={isHovered ? '#ffffff' : 'rgba(255, 255, 255, 0.08)'}
                    strokeWidth={isHovered ? 0.8 : 0.2}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredCell(cell)}
                    onMouseLeave={() => setHoveredCell(null)}
                  />

                  {cell.count > 0 && (
                    <text
                      x={cell.x_min + data.cell_width / 2}
                      y={cell.y_min + data.cell_height / 2 + 1.2}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="2.8"
                      fontFamily="monospace"
                      opacity={isHovered ? 1.0 : 0.8}
                      pointerEvents="none"
                    >
                      {cell.count}
                    </text>
                  )}
                </g>
              );
            })}
          </TacticalPitch>
        </div>

        {/* Sidebar Info & Disclaimer */}
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Player Activity Summary
            </h4>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Player:</span>
                <span className="font-semibold text-white">{data.player_name || 'Selected Player'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Category Events:</span>
                <span className="font-mono font-bold text-sky-400">{data.total_events}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Peak Zone Actions:</span>
                <span className="font-mono font-bold text-emerald-400">{data.max_cell_count}</span>
              </div>
            </div>

            {hoveredCell && (
              <div className="pt-2 border-t border-slate-800 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Zone Count:</span>
                  <span className="font-mono font-bold text-indigo-400">{hoveredCell.count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Zone Intensity:</span>
                  <span className="font-mono text-emerald-400">
                    {(hoveredCell.density * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Strict Data Transparency Warning */}
          <div className="bg-amber-950/20 border border-amber-800/40 rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center space-x-1.5 text-amber-400 text-xs font-semibold">
              <span>⚠️</span>
              <span>Event Location Disclaimer</span>
            </div>
            <p className="text-[11px] text-amber-200/80 leading-relaxed">
              This visualizes discrete event locations (passes, touches, carries, defensive actions) recorded by StatsBomb. It does <strong>not</strong> represent continuous GPS tracking or physical off-ball running distance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
