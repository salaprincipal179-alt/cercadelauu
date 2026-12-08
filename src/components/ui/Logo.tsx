import React from 'react';

interface LogoProps {
  compact?: boolean;
  light?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ compact = false, light = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#123C68] to-[#2875B9] shadow-md ring-1 ring-white/20">
        <svg viewBox="0 0 64 64" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M14 30L32 15L50 30V49C50 50.6569 48.6569 52 47 52H17C15.3431 52 14 50.6569 14 49V30Z"
            fill="#FFFFFF"
            fillOpacity="0.95"
          />
          <path
            d="M26 52V37C26 35.8954 26.8954 35 28 35H36C37.1046 35 38 35.8954 38 37V52H26Z"
            fill="#2875B9"
          />
          <circle cx="48" cy="16" r="7" fill="#34D399" stroke="#123C68" strokeWidth="2.5" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className={`block font-['Plus_Jakarta_Sans'] text-base font-extrabold tracking-tight ${light ? 'text-white' : 'text-[#123C68]'}`}>
            Cerca de la U
          </span>
          <span className={`block text-[11px] font-medium ${light ? 'text-[#EAF2F8]/80' : 'text-slate-500'}`}>
            Tu espacio cerca de la universidad
          </span>
        </div>
      )}
    </div>
  );
};
