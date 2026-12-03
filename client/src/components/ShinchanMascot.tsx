import React from 'react';

export const ShinchanBadgeIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
    <rect x="6" y="6" width="116" height="116" rx="28" fill="#FFD166" stroke="#2B1D19" strokeWidth="6" />
    <path d="M28 116 C28 90, 44 80, 64 80 C84 80, 100 90, 100 116 Z" fill="#E63946" stroke="#2B1D19" strokeWidth="5" />
    <path d="M38 42 C34 42, 30 50, 34 58 C34 72, 46 84, 66 84 C84 84, 96 72, 96 56 C96 36, 82 26, 64 26 C48 26, 38 34, 38 42 Z" fill="#FFE0C2" stroke="#2B1D19" strokeWidth="5" />
    <path d="M37 46 C36 30, 50 22, 66 22 C84 22, 96 34, 96 50 C92 40, 82 36, 70 36 C56 36, 44 40, 37 46 Z" fill="#2B1D19" />
    <path d="M46 46 Q53 39 60 46" fill="none" stroke="#2B1D19" strokeWidth="6" strokeLinecap="round" />
    <path d="M68 46 Q75 39 82 46" fill="none" stroke="#2B1D19" strokeWidth="6" strokeLinecap="round" />
    <circle cx="53" cy="54" r="4" fill="#2B1D19" />
    <circle cx="75" cy="54" r="4" fill="#2B1D19" />
    <ellipse cx="44" cy="64" rx="6" ry="3.5" fill="#FF8FA3" opacity="0.75" />
    <ellipse cx="83" cy="64" rx="6" ry="3.5" fill="#FF8FA3" opacity="0.75" />
    <path d="M57 68 Q64 78 72 68 Z" fill="#C94A5A" stroke="#2B1D19" strokeWidth="3" strokeLinejoin="round" />
  </svg>
);

export const ShiroIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
    <circle cx="48" cy="48" r="42" fill="#E0F7FA" stroke="#2B1D19" strokeWidth="5" />
    {/* Ears */}
    <ellipse cx="24" cy="48" rx="9" ry="14" fill="#FFFFFF" stroke="#2B1D19" strokeWidth="4" transform="rotate(15 24 48)" />
    <ellipse cx="72" cy="48" rx="9" ry="14" fill="#FFFFFF" stroke="#2B1D19" strokeWidth="4" transform="rotate(-15 72 48)" />
    {/* Fluffy Head */}
    <path d="M26 46 C26 30, 38 22, 48 22 C58 22, 70 30, 70 46 C70 62, 60 70, 48 70 C36 70, 26 62, 26 46 Z" fill="#FFFFFF" stroke="#2B1D19" strokeWidth="4.5" />
    {/* Blue Collar */}
    <path d="M35 69 Q48 75 61 69" fill="none" stroke="#0284C7" strokeWidth="6" strokeLinecap="round" />
    {/* Eyes & Nose */}
    <circle cx="40" cy="45" r="3" fill="#2B1D19" />
    <circle cx="56" cy="45" r="3" fill="#2B1D19" />
    <ellipse cx="48" cy="52" rx="4.5" ry="3" fill="#2B1D19" />
  </svg>
);
