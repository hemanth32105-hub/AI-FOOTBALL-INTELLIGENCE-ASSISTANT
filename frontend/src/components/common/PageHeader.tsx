import React from 'react';
import { Badge } from './Badge';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  phase: string;
  icon?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  phase,
  icon,
}) => {
  return (
    <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 rounded-xl border border-emerald-950/70 bg-gradient-to-r from-[#0c1611] to-[#08100c] shadow-lg">
      <div className="flex items-center gap-4">
        {icon && (
          <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-500/20 text-emerald-400">
            {icon}
          </div>
        )}
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
            <Badge variant="green" size="sm">{phase}</Badge>
          </div>
          <p className="text-sm text-slate-400 mt-1">{subtitle}</p>
        </div>
      </div>
      <div className="text-xs text-slate-500 font-mono flex items-center gap-2 self-start md:self-auto">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        Architecture V2 Core
      </div>
    </div>
  );
};
