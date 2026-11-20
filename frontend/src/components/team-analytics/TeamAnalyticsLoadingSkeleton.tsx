import React from 'react';

export const TeamAnalyticsLoadingSkeleton: React.FC = () => {
  return (
    <div data-testid="team-analytics-loading-skeleton" className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="p-6 rounded-xl bg-slate-900/60 border border-emerald-950/40">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-2 text-center md:text-left">
            <div className="h-7 w-64 bg-slate-800 rounded"></div>
            <div className="h-4 w-40 bg-slate-800/60 rounded"></div>
          </div>
          <div className="h-10 w-32 bg-slate-800/80 rounded-lg"></div>
        </div>
      </div>

      {/* Comparison Overview Skeleton */}
      <div className="p-6 rounded-xl bg-slate-900/60 border border-emerald-950/40 space-y-4">
        <div className="h-5 w-48 bg-slate-800 rounded"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-20 bg-slate-800/40 rounded-lg border border-slate-800/50 p-3 space-y-2">
              <div className="h-3 w-24 bg-slate-700/50 rounded"></div>
              <div className="flex justify-between items-center">
                <div className="h-6 w-12 bg-emerald-900/40 rounded"></div>
                <div className="h-6 w-12 bg-sky-900/40 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Analytics Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="p-5 rounded-xl bg-slate-900/60 border border-emerald-950/40 space-y-3">
            <div className="h-5 w-36 bg-slate-800 rounded"></div>
            <div className="space-y-2">
              {[...Array(5)].map((_, j) => (
                <div key={j} className="h-8 bg-slate-800/30 rounded flex justify-between items-center px-3">
                  <div className="h-4 w-10 bg-slate-700/40 rounded"></div>
                  <div className="h-4 w-28 bg-slate-700/30 rounded"></div>
                  <div className="h-4 w-10 bg-slate-700/40 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
