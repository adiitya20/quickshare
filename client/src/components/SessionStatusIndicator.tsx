import React from 'react';
import { SessionStatus } from '../types/index.js';
import { Radio, Smartphone, FileUp, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

interface SessionStatusIndicatorProps {
  status: SessionStatus;
  receivedCount?: number;
  whatsappLinked?: boolean;
  pairedPhoneMasked?: string | null;
}

export const SessionStatusIndicator: React.FC<SessionStatusIndicatorProps> = ({
  status,
  receivedCount = 0,
  whatsappLinked = false,
  pairedPhoneMasked = null
}) => {
  switch (status) {
    case 'WAITING':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-[#fef3c7] text-[#2b1d19] border-2 border-[#2b1d19] shadow-comic-sm text-xs font-extrabold">
          <Radio className="w-4 h-4 animate-pulse text-[#e63946]" />
          <span>Waiting for phone to scan QR...</span>
        </div>
      );

    case 'CONNECTED':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-[#d1fae5] text-[#2b1d19] border-2 border-[#2b1d19] shadow-comic-sm text-xs font-extrabold">
          <Smartphone className="w-4 h-4 text-emerald-700 animate-bounce" />
          <span>
            {whatsappLinked
              ? `WhatsApp linked (${pairedPhoneMasked || 'Phone'}) ✓`
              : 'Phone connected ✓'}
          </span>
        </div>
      );

    case 'UPLOADING':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-[#e0f2fe] text-[#2b1d19] border-2 border-[#2b1d19] shadow-comic-sm text-xs font-extrabold">
          <FileUp className="w-4 h-4 animate-spin text-sky-700" />
          <span>Receiving files...</span>
        </div>
      );

    case 'READY':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-[#a7f3d0] text-[#2b1d19] border-2 border-[#2b1d19] shadow-comic-sm text-xs font-extrabold">
          <CheckCircle2 className="w-4 h-4 text-emerald-800" />
          <span>
            {receivedCount} file{receivedCount === 1 ? '' : 's'} ready on PC
            {whatsappLinked && pairedPhoneMasked ? ` • WA ${pairedPhoneMasked}` : ''}
          </span>
        </div>
      );

    case 'EXPIRED':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-[#ffe4e6] text-[#9f1239] border-2 border-[#2b1d19] shadow-comic-sm text-xs font-extrabold">
          <AlertTriangle className="w-4 h-4 text-[#e63946]" />
          <span>Session Expired</span>
        </div>
      );

    case 'CLOSED':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-slate-200 text-[#2b1d19] border-2 border-[#2b1d19] shadow-comic-sm text-xs font-extrabold">
          <XCircle className="w-4 h-4 text-slate-700" />
          <span>Session Closed</span>
        </div>
      );

    default:
      return null;
  }
};
