import React from 'react';
import { Loader2 } from 'lucide-react';

interface PlayerAnalyticsLoadingProps {
  message?: string;
}

export const PlayerAnalyticsLoading: React.FC<PlayerAnalyticsLoadingProps> = ({
  message = 'Calculating Player Analytics...',
}) => {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 bg-slate-800 rounded-xl"></div>
          <div className="space-y-2">
            <div className="h-5 w-48 bg-slate-800 rounded"></div>
            <div className="h-3 w-32 bg-slate-800 rounded"></div>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="h-10 w-24 bg-slate-800 rounded-lg"></div>
          <div className="h-10 w-32 bg-slate-800 rounded-lg"></div>
        </div>
      </div>

      {/* KPI Cards skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="h-3 w-16 bg-slate-800 rounded"></div>
            <div className="h-7 w-20 bg-slate-800 rounded"></div>
            <div className="h-2 w-12 bg-slate-800 rounded"></div>
          </div>
        ))}
      </div>

      {/* Main content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 h-96"></div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 h-96"></div>
      </div>

      <div className="flex items-center justify-center space-x-2 py-4 text-xs text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
        <span>{message}</span>
      </div>
    </div>
  );
};
