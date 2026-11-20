import React from 'react';

interface PitchMarkingsProps {
  strokeColor?: string;
  strokeWidth?: number;
  showDirectionArrow?: boolean;
}

export const PitchMarkings: React.FC<PitchMarkingsProps> = ({
  strokeColor = 'rgba(255, 255, 255, 0.45)',
  strokeWidth = 0.6,
  showDirectionArrow = true,
}) => {
  return (
    <g className="pitch-markings" pointerEvents="none">
      {/* Outer touchlines & goal lines */}
      <rect
        x={0}
        y={0}
        width={120}
        height={80}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Halfway line */}
      <line
        x1={60}
        y1={0}
        x2={60}
        y2={80}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Centre circle (radius 9.15 yards) */}
      <circle
        cx={60}
        cy={40}
        r={9.15}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Centre spot */}
      <circle
        cx={60}
        cy={40}
        r={0.8}
        fill={strokeColor}
      />

      {/* Left Penalty Area (Defending half if home) [0, 18] x [18, 62] */}
      <rect
        x={0}
        y={18}
        width={18}
        height={44}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Left 6-Yard Box [0, 6] x [30, 50] */}
      <rect
        x={0}
        y={30}
        width={6}
        height={20}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Left Penalty Spot (12, 40) */}
      <circle
        cx={12}
        cy={40}
        r={0.8}
        fill={strokeColor}
      />

      {/* Left Penalty Arc: arc outside box (x > 18) centered at (12, 40) with r=9.15 */}
      <path
        d="M 18 33.15 A 9.15 9.15 0 0 1 18 46.85"
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Left Goal mouth [-2, 0] x [36, 44] */}
      <rect
        x={-2}
        y={36}
        width={2}
        height={8}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Right Penalty Area [102, 120] x [18, 62] */}
      <rect
        x={102}
        y={18}
        width={18}
        height={44}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Right 6-Yard Box [114, 120] x [30, 50] */}
      <rect
        x={114}
        y={30}
        width={6}
        height={20}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Right Penalty Spot (108, 40) */}
      <circle
        cx={108}
        cy={40}
        r={0.8}
        fill={strokeColor}
      />

      {/* Right Penalty Arc: arc outside box (x < 102) centered at (108, 40) with r=9.15 */}
      <path
        d="M 102 33.15 A 9.15 9.15 0 0 0 102 46.85"
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Right Goal mouth [120, 122] x [36, 44] */}
      <rect
        x={120}
        y={36}
        width={2}
        height={8}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />

      {/* Corner Arcs (r=1.0) */}
      <path d="M 0 1.5 A 1.5 1.5 0 0 0 1.5 0" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
      <path d="M 0 78.5 A 1.5 1.5 0 0 1 1.5 80" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
      <path d="M 120 1.5 A 1.5 1.5 0 0 1 118.5 0" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
      <path d="M 120 78.5 A 1.5 1.5 0 0 0 118.5 80" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />

      {/* Attacking Direction Indicator (Left to Right) */}
      {showDirectionArrow && (
        <g opacity={0.65}>
          <text
            x={60}
            y={76}
            textAnchor="middle"
            fill={strokeColor}
            fontSize="3.2"
            fontFamily="monospace"
            letterSpacing="0.2em"
          >
            ATTACKING DIRECTION →
          </text>
        </g>
      )}
    </g>
  );
};
