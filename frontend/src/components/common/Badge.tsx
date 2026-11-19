import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'green' | 'blue' | 'yellow' | 'red' | 'gray';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'green',
  size = 'md',
}) => {
  const variantStyles = {
    green: 'bg-emerald-950/70 text-emerald-400 border-emerald-500/30',
    blue: 'bg-sky-950/70 text-sky-400 border-sky-500/30',
    yellow: 'bg-amber-950/70 text-amber-400 border-amber-500/30',
    red: 'bg-rose-950/70 text-rose-400 border-rose-500/30',
    gray: 'bg-slate-800 text-slate-300 border-slate-700',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border tracking-wide uppercase ${variantStyles[variant]} ${sizeStyles[size]}`}
    >
      {children}
    </span>
  );
};
