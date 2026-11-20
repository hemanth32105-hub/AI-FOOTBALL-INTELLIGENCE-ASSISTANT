import React, { useState } from 'react';
import type { HeatmapOut, HeatmapCell, HeatmapCategory } from '../../types/tactical';
import { TacticalPitch } from './TacticalPitch';

interface TeamHeatmapProps {
  data: HeatmapOut;
  homeTeamName: string;
  awayTeamName: string;
  homeTeamId: number;
  awayTeamId: number;
  activeCategory: HeatmapCategory;
  onCategoryChange: (category: HeatmapCategory) => void;
  activePeriod?: number | null;
  onPeriodChange: (period: number | null) => void;
  activeTeamId?: number | null;
  onTeamChange: (teamId: number | null) => void;
}

export const TeamHeatmap: React.FC<TeamHeatmapProps> = ({
  data,
  homeTeamName,
  awayTeamName,
  homeTeamId,
  awayTeamId,
  activeCategory,
  onCategoryChange,
  activePeriod,
  onPeriodChange,
  activeTeamId,
  onTeamChange,
}) => {
  const [displayMode, setDisplayMode] = useState<'density' | 'counts'>('density');
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  // Density color interpolation
  const getCellFill = (density: number) => {
    if (density === 0) return 'transparent';
    if (density < 0.15) return 'rgba(56, 189, 248, 0.25)'; // Sky 400
    if (density < 0.35) return 'rgba(20, 184, 166, 0.45)'; // Teal 500
    if (density < 0.60) return 'rgba(234, 179, 8, 0.65)';  // Yellow 500
    if (density < 0.85) return 'rgba(249, 115, 22, 0.80)'; // Orange 500
    return 'rgba(239, 68, 68, 0.92)';                      // Red 500
  };

  const categories: Array<{ id: HeatmapCategory; label: string }> = [
    { id: 'all', label: 'All Events' },
    { id: 'passes', label: 'Passes' },
    { id: 'carries', label: 'Carries' },
    { id: 'shots', label: 'Shots' },
    { id: 'defensive', label: 'Defensive Actions' },
    { id: 'pressures', label: 'Pressures' },
    { id: 'recoveries', label: 'Recoveries' },
    { id: 'interceptions', label: 'Interceptions' },
    { id: 'tackles', label: 'Tackles' },
  ];

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Team Selector */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Team:</span>
          <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              onClick={() => onTeamChange(null)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                activeTeamId === null ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Both Teams
            </button>
            <button
              onClick={() => onTeamChange(homeTeamId)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                activeTeamId === homeTeamId ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {homeTeamName}
            </button>
            <button
              onClick={() => onTeamChange(awayTeamId)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                activeTeamId === awayTeamId ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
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
            value={activePeriod ?? 'all'}
            onChange={(e) => onPeriodChange(e.target.value === 'all' ? null : Number(e.target.value))}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">Full Match (Excl. Shootout)</option>
            <option value={1}>1st Half</option>
            <option value={2}>2nd Half</option>
            <option value={3}>Extra Time 1</option>
            <option value={4}>Extra Time 2</option>
          </select>
        </div>

        {/* Mode Toggle: Density vs Counts */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Values:</span>
          <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs">
            <button
              onClick={() => setDisplayMode('density')}
              className={`px-2.5 py-1 rounded transition ${
                displayMode === 'density' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'
              }`}
            >
              Density %
            </button>
            <button
              onClick={() => setDisplayMode('counts')}
              className={`px-2.5 py-1 rounded transition ${
                displayMode === 'counts' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'
              }`}
            >
              Raw Counts
            </button>
          </div>
        </div>
      </div>

      {/* Category Pills Strip */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => onCategoryChange(c.id)}
            className={`px-3 py-1.5 text-xs rounded-lg whitespace-nowrap transition border ${
              activeCategory === c.id
                ? 'bg-indigo-600 border-indigo-500 text-white font-semibold shadow'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Tactical Pitch with 2D Heatmap Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div className="lg:col-span-3">
          <TacticalPitch
            title={`${data.team_name || 'Team'} Spatial Heatmap (${categories.find((c) => c.id === activeCategory)?.label})`}
            subtitle="Deterministic 12x8 spatial aggregation grid. Attacking Left-to-Right."
            theme="tactical"
          >
            {/* Heatmap Grid Cells */}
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
                    className="transition-colors duration-150 cursor-pointer"
                    onMouseEnter={() => setHoveredCell(cell)}
                    onMouseLeave={() => setHoveredCell(null)}
                  />

                  {/* Optional value label inside cell when count > 0 */}
                  {cell.count > 0 && (
                    <text
                      x={cell.x_min + data.cell_width / 2}
                      y={cell.y_min + data.cell_height / 2 + 1.2}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="2.8"
                      fontFamily="monospace"
                      opacity={isHovered ? 1.0 : cell.density > 0.4 ? 0.9 : 0.6}
                      pointerEvents="none"
                    >
                      {displayMode === 'density' ? `${Math.round(cell.density * 100)}%` : cell.count}
                    </text>
                  )}
                </g>
              );
            })}
          </TacticalPitch>
        </div>

        {/* Heatmap Legend & Cell Inspector */}
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Intensity Gradient
            </h4>

            {/* Gradient Bar */}
            <div className="space-y-1.5">
              <div
                className="h-4 rounded-md w-full border border-slate-700/60"
                style={{
                  background:
                    'linear-gradient(to right, rgba(56, 189, 248, 0.3), rgba(20, 184, 166, 0.5), rgba(234, 179, 8, 0.7), rgba(249, 115, 22, 0.85), rgba(239, 68, 68, 1))',
                }}
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Total Events Binned:</span>
                <span className="font-mono font-bold text-white">{data.total_events}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Peak Cell Count:</span>
                <span className="font-mono font-bold text-emerald-400">{data.max_cell_count}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Grid Resolution:</span>
                <span className="font-mono text-slate-300">
                  {data.grid_cols} × {data.grid_rows} (10×10m)
                </span>
              </div>
            </div>

            {/* Cell Focus Info */}
            <div className="pt-2 border-t border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block mb-2">Cell Inspector</span>
              {hoveredCell ? (
                <div className="bg-slate-950/80 rounded-lg p-2.5 border border-slate-800 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Coordinates:</span>
                    <span className="font-mono text-white">
                      [{hoveredCell.x_min}-{hoveredCell.x_max}, {hoveredCell.y_min}-{hoveredCell.y_max}]
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Event Count:</span>
                    <span className="font-mono font-bold text-sky-400">{hoveredCell.count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Relative Density:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {(hoveredCell.density * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic">Hover any grid cell on the pitch to inspect.</p>
              )}
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 text-[11px] text-slate-400 space-y-1.5">
            <span className="font-semibold text-slate-300 block">Methodological Note</span>
            <p>
              StatsBomb events are discrete event recordings (passes, shots, touches). This heatmap represents spatial on-ball frequency, not physical player distance tracking.
            </p>
            <p className="text-slate-500 text-[10px]">
              Relative density (%) is normalized to this selection's peak cell count ({data.max_cell_count} events). For direct absolute volume comparison between teams, switch display to 'Raw Counts'.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
