import React, { useState } from 'react';
import type { PassingNetworkOut, PassingNetworkNode, PassingNetworkEdge } from '../../types/tactical';
import { TacticalPitch } from './TacticalPitch';

interface PassingNetworkProps {
  data: PassingNetworkOut;
  teamName: string;
  minThreshold: number;
  onMinThresholdChange: (threshold: number) => void;
  completedOnly: boolean;
  onCompletedOnlyChange: (completedOnly: boolean) => void;
  periodFilter?: number | null;
  onPeriodFilterChange: (period: number | null) => void;
}

export const PassingNetwork: React.FC<PassingNetworkProps> = ({
  data,
  teamName,
  minThreshold,
  onMinThresholdChange,
  completedOnly,
  onCompletedOnlyChange,
  periodFilter,
  onPeriodFilterChange,
}) => {
  const [hoveredNode, setHoveredNode] = useState<PassingNetworkNode | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<PassingNetworkEdge | null>(null);
  const [selectedNode, setSelectedNode] = useState<PassingNetworkNode | null>(null);

  const activeNode = hoveredNode || selectedNode;

  // Node lookup for quick edge endpoint coordinates
  const nodeMap = new Map<number, PassingNetworkNode>();
  data.nodes.forEach((n) => nodeMap.set(n.player_id, n));

  // Determine if edge is connected to active node
  const isEdgeConnected = (edge: PassingNetworkEdge) => {
    if (!activeNode) return true;
    return edge.passer_id === activeNode.player_id || edge.recipient_id === activeNode.player_id;
  };

  // Connected edges for inspector
  const activeNodeEdges = activeNode
    ? data.edges.filter(
        (e) => e.passer_id === activeNode.player_id || e.recipient_id === activeNode.player_id
      )
    : [];

  return (
    <div className="space-y-6">
      {/* Network Controls Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Min Pass Volume Threshold */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Min Passes:
          </span>
          <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs">
            {[1, 2, 3, 5, 8].map((t) => (
              <button
                key={t}
                onClick={() => onMinThresholdChange(t)}
                className={`px-2.5 py-1 rounded transition ${
                  minThreshold === t
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ≥{t}
              </button>
            ))}
          </div>
        </div>

        {/* Completed Only Toggle */}
        <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={completedOnly}
            onChange={(e) => onCompletedOnlyChange(e.target.checked)}
            className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-0"
          />
          <span>Completed Passes Only</span>
        </label>

        {/* Period Selector */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Period:
          </span>
          <select
            value={periodFilter ?? 'all'}
            onChange={(e) => onPeriodFilterChange(e.target.value === 'all' ? null : Number(e.target.value))}
            className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">Full Match (Excl. Shootout)</option>
            <option value={1}>1st Half</option>
            <option value={2}>2nd Half</option>
            <option value={3}>Extra Time 1</option>
            <option value={4}>Extra Time 2</option>
          </select>
        </div>
      </div>

      {/* Main Pitch and Side Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Tactical Pitch with Network */}
        <div className="lg:col-span-3">
          <TacticalPitch
            title={`${teamName} Passing Network`}
            subtitle="Nodes positioned at average pass origins. Line thickness scales with pass volume."
            theme="tactical"
          >
            <defs>
              <marker
                id="pass-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="3.5"
                markerHeight="3.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#38bdf8" opacity="0.8" />
              </marker>
            </defs>

            {/* Passing Edges (Rendered under nodes) */}
            {data.edges.map((edge) => {
              const passer = nodeMap.get(edge.passer_id);
              const recipient = nodeMap.get(edge.recipient_id);
              if (!passer || !recipient) return null;

              const connected = isEdgeConnected(edge);
              const isHovered =
                hoveredEdge?.passer_id === edge.passer_id &&
                hoveredEdge?.recipient_id === edge.recipient_id;

              const strokeWidth = Math.min(3.8, Math.max(0.8, edge.completed_count * 0.35));
              const strokeColor = isHovered
                ? '#38bdf8'
                : connected && activeNode
                ? '#818cf8'
                : '#475569';
              const opacity = isHovered ? 1.0 : activeNode ? (connected ? 0.9 : 0.15) : 0.65;

              return (
                <line
                  key={`${edge.passer_id}-${edge.recipient_id}`}
                  x1={passer.avg_x}
                  y1={passer.avg_y}
                  x2={recipient.avg_x}
                  y2={recipient.avg_y}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeOpacity={opacity}
                  strokeLinecap="round"
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredEdge(edge)}
                  onMouseLeave={() => setHoveredEdge(null)}
                />
              );
            })}

            {/* Player Nodes */}
            {data.nodes.map((node) => {
              const isHovered = hoveredNode?.player_id === node.player_id;
              const isSelected = selectedNode?.player_id === node.player_id;
              const active = isHovered || isSelected;

              // Radius scaled slightly with pass volume
              const r = Math.min(5.2, Math.max(3.2, 3.0 + node.completed_passes * 0.04));

              return (
                <g
                  key={node.player_id}
                  className="cursor-pointer transition-transform duration-150"
                  onClick={() =>
                    setSelectedNode(selectedNode?.player_id === node.player_id ? null : node)
                  }
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {/* Outer glow ring for active node */}
                  {active && (
                    <circle
                      cx={node.avg_x}
                      cy={node.avg_y}
                      r={r + 1.8}
                      fill="none"
                      stroke="#818cf8"
                      strokeWidth={0.8}
                      strokeDasharray="2 1.5"
                    />
                  )}

                  {/* Primary Node Circle */}
                  <circle
                    cx={node.avg_x}
                    cy={node.avg_y}
                    r={r}
                    fill={active ? '#6366f1' : node.is_starter ? '#1e293b' : '#334155'}
                    stroke={active ? '#ffffff' : '#64748b'}
                    strokeWidth={active ? 1.2 : 0.7}
                    filter={active ? 'url(#pitch-glow)' : undefined}
                  />

                  {/* Jersey Number */}
                  <text
                    x={node.avg_x}
                    y={node.avg_y + 1.1}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={r * 0.75}
                    fontWeight="bold"
                    fontFamily="monospace"
                    pointerEvents="none"
                  >
                    {node.jersey_number ?? '?'}
                  </text>

                  {/* Player Name Label */}
                  <text
                    x={node.avg_x}
                    y={node.avg_y + r + 2.8}
                    textAnchor="middle"
                    fill={active ? '#ffffff' : '#cbd5e1'}
                    fontSize="2.4"
                    fontWeight={active ? 'bold' : 'normal'}
                    fontFamily="sans-serif"
                    pointerEvents="none"
                  >
                    {node.player_name.split(' ').slice(-1)[0]}
                  </text>
                </g>
              );
            })}
          </TacticalPitch>
        </div>

        {/* Network & Node Inspector */}
        <div className="space-y-4">
          {/* Active Node Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Player Network Details
            </h4>

            {activeNode ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div>
                    <h5 className="font-bold text-white text-sm">
                      #{activeNode.jersey_number} {activeNode.player_name}
                    </h5>
                    <p className="text-[11px] text-slate-400">{activeNode.position_name || 'Player'}</p>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                      activeNode.is_starter
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {activeNode.is_starter ? 'Starter' : 'Sub'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="bg-slate-950/60 p-2 rounded border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block uppercase">Completed</span>
                    <span className="font-mono font-bold text-base text-white">
                      {activeNode.completed_passes} / {activeNode.total_passes}
                    </span>
                  </div>
                  <div className="bg-slate-950/60 p-2 rounded border border-slate-800/60">
                    <span className="text-[10px] text-slate-400 block uppercase">Pass Accuracy</span>
                    <span className="font-mono font-bold text-base text-emerald-400">
                      {activeNode.pass_accuracy}%
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                    Key Connections ({activeNodeEdges.length})
                  </span>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {activeNodeEdges.map((e) => {
                      const isPassing = e.passer_id === activeNode.player_id;
                      const partnerName = isPassing ? e.recipient_name : e.passer_name;
                      return (
                        <div
                          key={`${e.passer_id}-${e.recipient_id}`}
                          className="flex items-center justify-between bg-slate-950/40 px-2 py-1.5 rounded text-[11px] border border-slate-800/40"
                        >
                          <span className="truncate pr-2 text-slate-300">
                            {isPassing ? '→ ' : '← '} {partnerName}
                          </span>
                          <span className="font-mono text-indigo-400 font-bold whitespace-nowrap">
                            {e.completed_count} ({e.completion_rate}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : hoveredEdge ? (
              <div className="space-y-2 text-xs">
                <span className="text-slate-400 text-[11px] block uppercase font-semibold">
                  Passing Link
                </span>
                <p className="font-bold text-white">
                  {hoveredEdge.passer_name} → {hoveredEdge.recipient_name}
                </p>
                <div className="flex justify-between bg-slate-950/60 p-2 rounded border border-slate-800">
                  <span className="text-slate-400">Completed Passes:</span>
                  <span className="font-mono font-bold text-sky-400">
                    {hoveredEdge.completed_count} / {hoveredEdge.pass_count}
                  </span>
                </div>
                <div className="flex justify-between bg-slate-950/60 p-2 rounded border border-slate-800">
                  <span className="text-slate-400">Success Rate:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {hoveredEdge.completion_rate}%
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic py-2">
                Click or hover any player node or passing line to inspect network metrics.
              </p>
            )}
          </div>

          {/* Network Summary KPI */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-2 text-xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Team Network Volume
            </h4>
            <div className="flex justify-between">
              <span className="text-slate-400">Unique Passing Links (Directed Pairs):</span>
              <span className="font-mono font-bold text-white">{data.edges.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Completed Passes Represented:</span>
              <span className="font-mono font-bold text-indigo-400">{data.total_network_passes}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
