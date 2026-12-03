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
    <header className="sticky top-0 z-30 bg-[#fff9eb]/95 backdrop-blur-md border-b-[2.5px] border-[#2b1d19]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl shadow-comic-sm group-hover:scale-105 group-hover:-rotate-3 transition-transform overflow-hidden">
            <ShinchanBadgeIcon className="w-10 h-10" />
          </div>
          <div>
            <span className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#2b1d19]">
              Shinchan<span className="text-[#e63946]">It</span>
            </span>
            <span className="hidden sm:inline-block ml-2.5 text-[11px] px-2.5 py-0.5 rounded-full bg-[#ffd166] text-[#2b1d19] font-extrabold border-2 border-[#2b1d19]">
              Instant File & Data Share
            </span>
          </div>
        </Link>

        {pcId && (
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-[#fff3c4] border-2 border-[#2b1d19] shadow-comic-sm text-xs sm:text-sm font-bold text-[#2b1d19]">
            {isMobile ? <Smartphone className="w-4 h-4 text-[#e63946]" /> : <Monitor className="w-4 h-4 text-[#e63946]" />}
            <span>Target: <strong className="text-[#e63946]">{pcId}</strong></span>
          </div>
        )}

        <div className="flex items-center space-x-3 text-xs sm:text-sm">
          <div className="flex items-center space-x-1.5 text-[#2b1d19] font-extrabold bg-[#d1fae5] px-3 py-1 rounded-full border-2 border-[#2b1d19] shadow-comic-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span className="hidden md:inline">Shiro-Safe • No Login</span>
            <span className="md:hidden">No Login</span>
          </div>
        </div>
      </div>
    </header>
  );
};
