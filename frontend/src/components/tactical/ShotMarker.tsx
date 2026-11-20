import React from 'react';
import type { ShotMarkerData } from '../../types/tactical';

interface ShotMarkerProps {
  shot: ShotMarkerData;
  isSelected?: boolean;
  isHovered?: boolean;
  onSelect?: (shot: ShotMarkerData) => void;
  onHover?: (shot: ShotMarkerData | null) => void;
}

export const ShotMarker: React.FC<ShotMarkerProps> = ({
  shot,
  isSelected = false,
  isHovered = false,
  onSelect,
  onHover,
}) => {
  // Radius calculation scaled by xG (min 2.0 to max 6.5)
  const radius = Math.min(6.5, Math.max(2.0, 1.8 + Math.sqrt(shot.xg) * 4.5));

  // Outcome color coding
  const getColor = () => {
    if (shot.is_goal) return '#10b981'; // Emerald 500
    if (shot.outcome === 'Saved' || shot.outcome === 'Saved to Post') return '#38bdf8'; // Sky 400
    if (shot.outcome === 'Blocked') return '#f97316'; // Orange 500
    return '#f43f5e'; // Rose 500 for Off T, Wayward, Post
  };

  const color = getColor();
  const active = isSelected || isHovered;

  return (
    <g
      className="cursor-pointer transition-transform duration-150"
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(shot);
      }}
      onMouseEnter={() => onHover?.(shot)}
      onMouseLeave={() => onHover?.(null)}
    >
      {/* Trajectory vector if end coordinates present and active */}
      {active && shot.end_x !== null && shot.end_y !== null && (
        <line
          x1={shot.x}
          y1={shot.y}
          x2={shot.end_x}
          y2={shot.end_y}
          stroke={color}
          strokeWidth={0.8}
          strokeDasharray="1.5 1.0"
          opacity={0.85}
        />
      )}

      {/* Target destination point if active */}
      {active && shot.end_x !== null && shot.end_y !== null && (
        <circle
          cx={shot.end_x}
          cy={shot.end_y}
          r={0.8}
          fill={color}
          opacity={0.9}
        />
      )}

      {/* Outer focus halo for active shot */}
      {active && (
        <circle
          cx={shot.x}
          cy={shot.y}
          r={radius + 2.2}
          fill="none"
          stroke={color}
          strokeWidth={0.8}
          strokeDasharray="2 1.5"
          className="animate-spin-slow"
        />
      )}

      {/* Goal celebratory ring */}
      {shot.is_goal && (
        <circle
          cx={shot.x}
          cy={shot.y}
          r={radius + 1.2}
          fill="none"
          stroke="#34d399"
          strokeWidth={0.6}
          opacity={0.8}
        />
      )}

      {/* Primary Shot Circle */}
      <circle
        cx={shot.x}
        cy={shot.y}
        r={radius}
        fill={color}
        fillOpacity={shot.is_goal ? 0.95 : 0.75}
        stroke="#ffffff"
        strokeWidth={active ? 1.0 : 0.4}
        filter={shot.is_goal ? 'url(#goal-glow)' : active ? 'url(#pitch-glow)' : undefined}
      />

      {/* Inner indicator for goals (star/dot) */}
      {shot.is_goal && (
        <circle
          cx={shot.x}
          cy={shot.y}
          r={radius * 0.35}
          fill="#ffffff"
        />
      )}
    </g>
  );
};
