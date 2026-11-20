import React from 'react';
import { PitchMarkings } from './PitchMarkings';

interface TacticalPitchProps {
  children?: React.ReactNode;
  title?: string;
  subtitle?: string;
  showDirectionArrow?: boolean;
  className?: string;
  theme?: 'tactical' | 'grass' | 'clean';
  onPitchClick?: (x: number, y: number) => void;
}

export const TacticalPitch: React.FC<TacticalPitchProps> = ({
  children,
  title,
  subtitle,
  showDirectionArrow = true,
  className = '',
  theme = 'tactical',
  onPitchClick,
}) => {
  // Theme color configurations
  const themeStyles = {
    tactical: {
      bg: '#0f172a', // Deep slate navy
      bandEven: '#0f172a',
      bandOdd: '#131e36',
      markingColor: 'rgba(148, 163, 184, 0.45)', // slate-400
      border: 'border-slate-800',
    },
    grass: {
      bg: '#143823', // Pitch dark turf
      bandEven: '#143823',
      bandOdd: '#18432a',
      markingColor: 'rgba(255, 255, 255, 0.45)',
      border: 'border-emerald-900',
    },
    clean: {
      bg: '#020617', // Pitch dark black
      bandEven: '#020617',
      bandOdd: '#050c1f',
      markingColor: 'rgba(255, 255, 255, 0.35)',
      border: 'border-slate-800',
    },
  }[theme];

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onPitchClick) return;
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert pixel click coordinates to SVG pitch coordinates [0, 120] x [0, 80]
    const pitchX = (clickX / rect.width) * 128 - 4;
    const pitchY = (clickY / rect.height) * 88 - 4;

    if (pitchX >= 0 && pitchX <= 120 && pitchY >= 0 && pitchY <= 80) {
      onPitchClick(Number(pitchX.toFixed(1)), Number(pitchY.toFixed(1)));
    }
  };

  return (
    <div className={`relative flex flex-col w-full rounded-xl bg-slate-900/90 border ${themeStyles.border} shadow-2xl p-4 overflow-hidden ${className}`}>
      {(title || subtitle) && (
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-800/80">
          <div>
            {title && <h3 className="text-base font-semibold text-white tracking-wide">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400 bg-slate-800/80 px-2 py-1 rounded">
            <span>[0, 120] × [0, 80]</span>
          </div>
        </div>
      )}

      <div className="relative w-full aspect-[128/88] max-w-full mx-auto select-none">
        <svg
          viewBox="-4 -4 128 88"
          className="w-full h-full rounded-lg cursor-crosshair overflow-hidden"
          preserveAspectRatio="xMidYMid meet"
          onClick={handleSvgClick}
        >
          <defs>
            {/* Soft shadow filter for nodes/shots */}
            <filter id="pitch-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#38bdf8" floodOpacity="0.6" />
            </filter>
            <filter id="goal-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#10b981" floodOpacity="0.8" />
            </filter>
          </defs>

          {/* Turf base background */}
          <rect x="-4" y="-4" width="128" height="88" fill={themeStyles.bg} />

          {/* Vertical tactical mow strips (6 zones, 20m wide each) */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={i * 20}
              y={0}
              width={20}
              height={80}
              fill={i % 2 === 0 ? themeStyles.bandEven : themeStyles.bandOdd}
              opacity={0.7}
            />
          ))}

          {/* Pitch lines and canonical markings */}
          <PitchMarkings
            strokeColor={themeStyles.markingColor}
            strokeWidth={0.6}
            showDirectionArrow={showDirectionArrow}
          />

          {/* Interactive tactical overlays (shots, heatmaps, nodes, edges, players) */}
          {children}
        </svg>
      </div>
    </div>
  );
};
