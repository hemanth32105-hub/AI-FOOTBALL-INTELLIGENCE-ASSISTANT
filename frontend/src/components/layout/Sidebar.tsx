import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  BarChart3,
  UserCheck,
  Compass,
  Clock3,
  Sparkles,
  FileText,
  Layers,
} from 'lucide-react';

interface NavItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  tag: string;
  phase: string;
}

const navItems: NavItem[] = [
  {
    name: 'Match Centre',
    path: '/match-centre',
    icon: <CalendarDays className="w-4 h-4" />,
    tag: 'Matches & Lineups',
    phase: 'Phase 3',
  },
  {
    name: 'Team Analytics',
    path: '/team-analytics',
    icon: <BarChart3 className="w-4 h-4" />,
    tag: 'Possession & xG Flow',
    phase: 'Phase 4',
  },
  {
    name: 'Tactical Visualizations',
    path: '/tactical-viz',
    icon: <Compass className="w-4 h-4" />,
    tag: 'SVG Pitch & Formations',
    phase: 'Phase 5',
  },
  {
    name: 'Player Analytics',
    path: '/player-analytics',
    icon: <UserCheck className="w-4 h-4" />,
    tag: 'Radars & Spatial Maps',
    phase: 'Phase 6',
  },
  {
    name: 'Minute-by-Minute',
    path: '/minute-analysis',
    icon: <Clock3 className="w-4 h-4" />,
    tag: 'Phase Dynamics',
    phase: 'Phase 7',
  },
  {
    name: 'AI Intelligence',
    path: '/ai-intelligence',
    icon: <Sparkles className="w-4 h-4" />,
    tag: 'Ollama & FAISS RAG',
    phase: 'Phase 8',
  },
  {
    name: 'Match Reports',
    path: '/match-reports',
    icon: <FileText className="w-4 h-4" />,
    tag: 'Dossiers & PDF Export',
    phase: 'Phase 9',
  },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 border-r border-emerald-950/70 bg-[#070e0a]/95 flex flex-col justify-between shrink-0">
      <div className="p-4 space-y-6">
        <div className="px-2">
          <p className="text-[10px] font-mono tracking-widest text-emerald-500/70 uppercase">
            Tactical Modules
          </p>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `group flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-emerald-950/80 text-white border-l-4 border-l-emerald-400 border border-emerald-500/20 shadow-md shadow-emerald-950/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-emerald-950/30 border border-transparent'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <span className="text-emerald-400/80 group-hover:text-emerald-300">
                  {item.icon}
                </span>
                <span>{item.name}</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900/80 text-slate-500 group-hover:text-slate-400 border border-slate-800">
                {item.phase}
              </span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer architecture indicator */}
      <div className="p-4 border-t border-emerald-950/40 m-2 rounded-lg bg-[#050a07]">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-1">
          <Layers className="w-3.5 h-3.5 text-emerald-400" />
          <span>V2 Stack Architecture</span>
        </div>
        <p className="text-[11px] text-slate-500 font-mono leading-tight">
          React 19 + TypeScript + Vite<br />
          FastAPI + StatsBomb Engine
        </p>
      </div>
    </aside>
  );
};
