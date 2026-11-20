import React from 'react';
import {
  FileText,
  BarChart2,
  Users,
  Compass,
  Star,
  Clock,
  Sparkles,
} from 'lucide-react';

export interface SectionItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export const REPORT_SECTIONS: SectionItem[] = [
  { id: 'executive-summary', label: 'Summary', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'match-statistics', label: 'Match Stats', icon: <BarChart2 className="w-3.5 h-3.5" /> },
  { id: 'team-performance', label: 'Team Analytics', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'tactical-analysis', label: 'Tactics & Visuals', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'top-performers', label: 'Player Ratings', icon: <Star className="w-3.5 h-3.5" /> },
  { id: 'canonical-timeline', label: 'Timeline', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'ai-commentary', label: 'AI Intelligence', icon: <Sparkles className="w-3.5 h-3.5" /> },
];

interface ReportSectionNavigationProps {
  activeSection: string;
  onSelectSection: (sectionId: string) => void;
}

export const ReportSectionNavigation: React.FC<ReportSectionNavigationProps> = ({
  activeSection,
  onSelectSection,
}) => {
  return (
    <div className="sticky top-0 z-20 bg-[#070e0a]/95 backdrop-blur border-y border-emerald-950/80 py-2.5 px-1 -mx-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
      {REPORT_SECTIONS.map((sec) => {
        const isActive = activeSection === sec.id;
        return (
          <button
            key={sec.id}
            onClick={() => onSelectSection(sec.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
              isActive
                ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/50 shadow-sm shadow-emerald-950'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
            }`}
          >
            <span className={isActive ? 'text-emerald-400' : 'text-slate-500'}>
              {sec.icon}
            </span>
            <span>{sec.label}</span>
          </button>
        );
      })}
    </div>
  );
};
