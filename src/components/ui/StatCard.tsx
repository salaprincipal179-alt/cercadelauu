import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'blue' | 'green' | 'orange' | 'red' | 'dark';
  onClick?: () => void;
}

const TONE_MAP = {
  blue: 'bg-gradient-to-br from-[#EAF2F8] to-[#D6E7F5] text-[#2875B9]',
  dark: 'bg-gradient-to-br from-[#123C68] to-[#2875B9] text-white',
  green: 'bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-600',
  orange: 'bg-gradient-to-br from-amber-50 to-amber-100 text-amber-600',
  red: 'bg-gradient-to-br from-red-50 to-red-100 text-red-600',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'blue',
  onClick,
}) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`yummy-card flex w-full items-center justify-between rounded-3xl p-4 text-left ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#2875B9]/40' : ''
      }`}
    >
      <div className="min-w-0 flex-1 pr-3">
        <p className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-400">{title}</p>
        <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#123C68]">{value}</p>
        {subtitle && <p className="mt-0.5 text-[11px] font-medium text-slate-500">{subtitle}</p>}
      </div>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm ${TONE_MAP[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </Tag>
  );
};
