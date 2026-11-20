import React from 'react';
import { BarChart3, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const TeamAnalyticsEmptyState: React.FC = () => {
  return (
    <div
      data-testid="team-analytics-empty-state"
      className="flex flex-col items-center justify-center p-12 text-center rounded-xl bg-slate-900/60 border border-emerald-950/40 shadow-xl backdrop-blur-sm"
    >
      <div className="w-16 h-16 rounded-2xl bg-emerald-950/40 border border-emerald-500/20 flex items-center justify-center mb-5 text-emerald-400 shadow-inner">
        <BarChart3 className="w-8 h-8" />
      </div>
      <h3 className="text-xl font-bold text-slate-100 tracking-tight">No Active Match Selected</h3>
      <p className="mt-2 text-sm text-slate-400 max-w-md leading-relaxed">
        Select a match from the Match Centre to generate in-depth team analytics, including expected goals (xG),
        passing networks, pressing intensity (PPDA), and territorial tilt.
      </p>
      <Link
        to="/match-centre"
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-emerald-950/50"
      >
        Go to Match Centre
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
};
