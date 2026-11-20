import React from 'react';
import { UserX, AlertCircle } from 'lucide-react';

interface PlayerAnalyticsEmptyStateProps {
  message?: string;
  subtext?: string;
  onRetry?: () => void;
}

export const PlayerAnalyticsEmptyState: React.FC<PlayerAnalyticsEmptyStateProps> = ({
  message = 'No Player Data Available',
  subtext = 'Please select a match from the Match Centre to inspect individual player telemetry and performance analytics.',
  onRetry,
}) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center max-w-lg mx-auto my-12">
      <div className="w-16 h-16 bg-slate-800/80 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-700/60">
        <UserX className="w-8 h-8 text-slate-400" />
      </div>
      <h3 className="text-lg font-bold text-slate-200 mb-2">{message}</h3>
      <p className="text-xs text-slate-400 leading-relaxed mb-6">{subtext}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors"
        >
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Retry Loading</span>
        </button>
      )}
    </div>
  );
};
