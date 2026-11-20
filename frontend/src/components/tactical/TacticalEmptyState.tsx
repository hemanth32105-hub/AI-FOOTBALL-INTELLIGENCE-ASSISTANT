import React from 'react';

interface TacticalEmptyStateProps {
  title?: string;
  message?: string;
  onSelectMatchClick?: () => void;
}

export const TacticalEmptyState: React.FC<TacticalEmptyStateProps> = ({
  title = 'No Match Selected',
  message = 'Please select a fixture from the Match Centre to generate interactive tactical pitch visualizations.',
  onSelectMatchClick,
}) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center shadow-2xl max-w-xl mx-auto my-12 space-y-4">
      <div className="w-16 h-16 bg-indigo-950/60 border border-indigo-800/60 rounded-2xl flex items-center justify-center mx-auto text-3xl">
        ⚽
      </div>
      <div>
        <h3 className="text-xl font-bold text-white tracking-wide">{title}</h3>
        <p className="text-sm text-slate-400 mt-2 leading-relaxed">{message}</p>
      </div>
      {onSelectMatchClick && (
        <button
          onClick={onSelectMatchClick}
          className="mt-2 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 transition"
        >
          <span>Go to Match Centre</span>
          <span>→</span>
        </button>
      )}
    </div>
  );
};
