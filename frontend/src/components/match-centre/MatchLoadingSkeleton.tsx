import React from 'react';

export const MatchLoadingSkeleton: React.FC<{ type?: 'scoreboard' | 'stats' | 'timeline' | 'lineups' | 'full' }> = ({
  type = 'full',
}) => {
  return (
    <div className="space-y-6 animate-pulse">
      {(type === 'scoreboard' || type === 'full') && (
        <div className="rounded-xl border border-emerald-950/60 bg-[#0c1410]/90 p-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex-1 text-center md:text-right space-y-2">
              <div className="h-7 w-48 bg-emerald-950/60 rounded mx-auto md:ml-auto md:mr-0" />
              <div className="h-4 w-28 bg-emerald-950/40 rounded mx-auto md:ml-auto md:mr-0" />
            </div>
            <div className="flex flex-col items-center px-8 py-3 bg-[#080d0a] rounded-xl border border-emerald-950/60 min-w-[160px]">
              <div className="h-10 w-24 bg-emerald-950/80 rounded mb-2" />
              <div className="h-3 w-16 bg-emerald-950/40 rounded" />
            </div>
            <div className="flex-1 text-center md:text-left space-y-2">
              <div className="h-7 w-48 bg-emerald-950/60 rounded mx-auto md:mr-auto md:ml-0" />
              <div className="h-4 w-28 bg-emerald-950/40 rounded mx-auto md:mr-auto md:ml-0" />
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-emerald-950/40 flex flex-wrap justify-center gap-6">
            <div className="h-4 w-32 bg-emerald-950/40 rounded" />
            <div className="h-4 w-32 bg-emerald-950/40 rounded" />
            <div className="h-4 w-32 bg-emerald-950/40 rounded" />
          </div>
        </div>
      )}

      {(type === 'stats' || type === 'full') && (
        <div className="rounded-xl border border-emerald-950/60 bg-[#0c1410]/90 p-6 space-y-4">
          <div className="h-5 w-44 bg-emerald-950/60 rounded" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-4 w-10 bg-emerald-950/40 rounded" />
                <div className="h-3 flex-1 bg-emerald-950/30 rounded-full" />
                <div className="h-4 w-28 bg-emerald-950/50 rounded" />
                <div className="h-3 flex-1 bg-emerald-950/30 rounded-full" />
                <div className="h-4 w-10 bg-emerald-950/40 rounded" />
              </div>
            ))}
          </div>
        </div>
      )}

      {(type === 'timeline' || type === 'full') && (
        <div className="rounded-xl border border-emerald-950/60 bg-[#0c1410]/90 p-6 space-y-4">
          <div className="h-5 w-36 bg-emerald-950/60 rounded" />
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 p-2 bg-emerald-950/20 rounded-lg">
                <div className="h-6 w-10 bg-emerald-950/50 rounded" />
                <div className="h-6 w-6 rounded-full bg-emerald-950/60" />
                <div className="h-4 flex-1 bg-emerald-950/40 rounded" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
