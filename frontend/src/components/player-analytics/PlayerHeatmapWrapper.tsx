import React, { useState, useEffect } from 'react';
import { Loader2, AlertCircle, Eye } from 'lucide-react';
import type { HeatmapOut, HeatmapCell, HeatmapCategory } from '../../types/tactical';
import { getHeatmap } from '../../services/api';
import { TacticalPitch } from '../tactical/TacticalPitch';

interface PlayerHeatmapWrapperProps {
  matchId: number;
  playerId: number;
  playerName: string;
  teamName: string;
}

export const PlayerHeatmapWrapper: React.FC<PlayerHeatmapWrapperProps> = ({
  matchId,
  playerId,
  playerName,
  teamName,
}) => {
  const [activeCategory, setActiveCategory] = useState<HeatmapCategory>('all');
  const [heatmapData, setHeatmapData] = useState<HeatmapOut | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    getHeatmap(
      matchId,
      {
        player_id: playerId,
        category: activeCategory,
      },
      controller.signal
    )
      .then((data) => {
        setHeatmapData(data);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        setError('Failed to load spatial heatmap telemetry for this player.');
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [matchId, playerId, activeCategory]);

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
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
      {/* Category Pills Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Spatial Action Heatmap: {playerName}
          </h3>
          <p className="text-[11px] text-slate-400">
            {teamName} • Attacking left-to-right (0 to 120m pitch coordinate space)
          </p>
        </div>

        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCategory(c.id)}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap transition border ${
                activeCategory === c.id
                  ? 'bg-indigo-600 border-indigo-500 text-white font-semibold shadow-sm'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Pitch View */}
      {isLoading ? (
        <div className="h-96 flex flex-col items-center justify-center space-y-2 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
          <span className="text-xs">Computing player spatial distribution...</span>
        </div>
      ) : error ? (
        <div className="h-72 flex flex-col items-center justify-center text-center p-6 text-slate-400">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
          <span className="text-xs">{error}</span>
        </div>
      ) : heatmapData && heatmapData.total_events > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          <div className="lg:col-span-3">
            <TacticalPitch
              title={`${playerName} Heatmap (${categories.find((c) => c.id === activeCategory)?.label})`}
              subtitle={`${heatmapData.total_events} spatial actions recorded`}
              theme="tactical"
            >
              {heatmapData.cells.map((cell) => {
                const isHovered =
                  hoveredCell?.x_bin === cell.x_bin && hoveredCell?.y_bin === cell.y_bin;
                const fill = getCellFill(cell.density);

                return (
                  <g key={`${cell.x_bin}-${cell.y_bin}`}>
                    <rect
                      x={cell.x_min}
                      y={cell.y_min}
                      width={heatmapData.cell_width}
                      height={heatmapData.cell_height}
                      fill={fill}
                      stroke={isHovered ? '#ffffff' : 'rgba(255, 255, 255, 0.08)'}
                      strokeWidth={isHovered ? 0.8 : 0.2}
                      className="transition-colors duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredCell(cell)}
                      onMouseLeave={() => setHoveredCell(null)}
                    />
                    {cell.count > 0 && (
                      <text
                        x={cell.x_min + heatmapData.cell_width / 2}
                        y={cell.y_min + heatmapData.cell_height / 2 + 1.2}
                        textAnchor="middle"
                        fill="rgba(255, 255, 255, 0.75)"
                        fontSize="3.2"
                        fontFamily="monospace"
                        fontWeight="bold"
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

          {/* Side Info & Legend */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4 text-xs">
            <h4 className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
              Spatial Density Metrics
            </h4>

            <div className="space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Total Filtered Events</span>
                <span className="font-mono font-bold text-indigo-300">{heatmapData.total_events}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Peak Cell Activity</span>
                <span className="font-mono font-bold text-indigo-300">{heatmapData.max_cell_count}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Grid Resolution</span>
                <span className="font-mono text-slate-300">
                  {heatmapData.grid_cols}x{heatmapData.grid_rows} bins
                </span>
              </div>
            </div>

            {/* Density Gradient Legend */}
            <div className="pt-2">
              <span className="text-[10px] uppercase font-bold text-slate-500 mb-1.5 block">
                Density Intensity
              </span>
              <div className="h-2.5 rounded bg-gradient-to-r from-sky-400 via-yellow-400 to-red-500 w-full" />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                <span>Low</span>
                <span>Moderate</span>
                <span>High</span>
              </div>
            </div>

            {/* Hovered cell readout */}
            {hoveredCell && (
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] space-y-1">
                <div className="text-slate-400 font-medium">Cell Telemetry:</div>
                <div className="text-slate-200">
                  Bin [{hoveredCell.x_bin}, {hoveredCell.y_bin}]: <span className="font-bold text-indigo-300">{hoveredCell.count} actions</span>
                </div>
                <div className="text-slate-400 text-[10px] font-mono">
                  X: {hoveredCell.x_min.toFixed(0)}-{(hoveredCell.x_min + heatmapData.cell_width).toFixed(0)}m, Y: {hoveredCell.y_min.toFixed(0)}-{(hoveredCell.y_min + heatmapData.cell_height).toFixed(0)}m
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-500">
          <Eye className="w-7 h-7 mb-2 text-slate-600" />
          <span className="text-xs">No recorded events for {playerName} under "{categories.find((c) => c.id === activeCategory)?.label}".</span>
        </div>
      )}
    </div>
  );
};
