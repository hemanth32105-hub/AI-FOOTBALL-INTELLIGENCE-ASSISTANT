import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  pitchAccent?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  title,
  subtitle,
  action,
  pitchAccent = false,
}) => {
  return (
    <div
      className={`relative rounded-xl border border-emerald-950/60 bg-[#0c1410]/90 backdrop-blur-md p-6 shadow-xl transition-all duration-200 ${
        pitchAccent ? 'border-t-2 border-t-emerald-400' : ''
      } ${className}`}
    >
      {(title || action) && (
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-emerald-950/40">
          <div>
            {title && (
              <h3 className="text-base font-semibold text-slate-100 tracking-wide">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
