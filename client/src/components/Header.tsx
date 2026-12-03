import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Monitor, Smartphone } from 'lucide-react';
import { ShinchanBadgeIcon } from './ShinchanMascot.js';

interface HeaderProps {
  pcId?: string;
  isMobile?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ pcId, isMobile = false }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl shadow-sm group-hover:scale-105 group-hover:-rotate-3 transition-transform overflow-hidden border border-slate-200">
            <ShinchanBadgeIcon className="w-10 h-10" />
          </div>
          <div>
            <span className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-900">
              Shinchan<span className="text-rose-500">It</span>
            </span>
            <span className="hidden sm:inline-block ml-2.5 text-[11px] px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold border border-amber-300">
              Instant File & Data Share
            </span>
          </div>
        </Link>

        {pcId && (
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 shadow-sm text-xs sm:text-sm font-bold text-slate-800">
            {isMobile ? <Smartphone className="w-4 h-4 text-rose-500" /> : <Monitor className="w-4 h-4 text-sky-600" />}
            <span>Target: <strong className="text-rose-600">{pcId}</strong></span>
          </div>
        )}

        <div className="flex items-center space-x-3 text-xs sm:text-sm">
          <div className="flex items-center space-x-1.5 text-emerald-800 font-extrabold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="hidden md:inline">Shiro-Safe • No Login</span>
            <span className="md:hidden">No Login</span>
          </div>
        </div>
      </div>
    </header>
  );
};
