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
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 shadow-sm text-xs font-extrabold">
          <Radio className="w-4 h-4 animate-pulse text-rose-500" />
          <span>Waiting for phone to scan QR...</span>
        </div>
      );

    case 'CONNECTED':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-sky-50 text-sky-900 border border-sky-200 shadow-sm text-xs font-extrabold">
          <Smartphone className="w-4 h-4 text-sky-600 animate-bounce" />
          <span>
            {whatsappLinked
              ? `WhatsApp linked (${pairedPhoneMasked || 'Phone'}) ✓`
              : 'Phone connected ✓'}
          </span>
        </div>
      );

    case 'UPLOADING':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-900 border border-indigo-200 shadow-sm text-xs font-extrabold">
          <FileUp className="w-4 h-4 animate-spin text-indigo-600" />
          <span>Receiving files...</span>
        </div>
      );

    case 'READY':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm text-xs font-extrabold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>
            {receivedCount} file{receivedCount === 1 ? '' : 's'} ready on PC
            {whatsappLinked && pairedPhoneMasked ? ` • WA ${pairedPhoneMasked}` : ''}
          </span>
        </div>
      );

    case 'EXPIRED':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 shadow-sm text-xs font-extrabold">
          <AlertTriangle className="w-4 h-4 text-rose-600" />
          <span>Session Expired</span>
        </div>
      );

    case 'CLOSED':
      return (
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 shadow-sm text-xs font-extrabold">
          <XCircle className="w-4 h-4 text-slate-500" />
          <span>Session Closed</span>
        </div>
      );

    default:
      return null;
  }
};
