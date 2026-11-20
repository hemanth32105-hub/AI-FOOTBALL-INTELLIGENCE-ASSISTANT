import React from 'react';

export const TacticalLoadingSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Top filter bar skeleton */}
      <div className="h-14 bg-slate-800/60 rounded-xl border border-slate-800" />

      {/* KPI Cards skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-20 bg-slate-800/50 rounded-xl border border-slate-800" />
        ))}
      </div>

      {/* Main Pitch skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 aspect-[128/88] bg-slate-800/40 rounded-xl border border-slate-800 flex items-center justify-center">
          <div className="text-center space-y-2">
            <div className="inline-block w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400 font-mono">Loading StatsBomb spatial tactical data...</p>
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-44 bg-slate-800/50 rounded-xl border border-slate-800" />
          <div className="h-64 bg-slate-800/40 rounded-xl border border-slate-800" />
        </div>
      </div>
    </div>
  );
};
