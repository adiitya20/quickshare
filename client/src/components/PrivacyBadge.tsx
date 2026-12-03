import React from 'react';
import { Clock, Trash2, ShieldCheck } from 'lucide-react';
import { ShiroIcon } from './ShinchanMascot.js';

export const PrivacyBadge: React.FC = () => {
  return (
    <div className="bg-gradient-to-br from-sky-50 via-white to-amber-50/80 text-slate-900 rounded-3xl p-6 border-2 border-sky-200 shadow-lg">
      <div className="flex items-center space-x-3 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-sky-100 flex items-center justify-center border-2 border-sky-300 shrink-0 shadow-sm">
          <ShiroIcon className="w-9 h-9" />
        </div>
        <div>
          <h3 className="font-display font-bold text-lg text-slate-900">
            Shiro-Guarded Privacy
          </h3>
          <p className="text-xs font-semibold text-slate-600">
            Zero personal logins & zero permanent file storage on shared PCs
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1 text-xs">
        <div className="flex items-start space-x-3 bg-white p-4 rounded-2xl border border-emerald-200/80 shadow-sm">
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-slate-900 block mb-0.5">No Personal Logins</span>
            <span className="text-slate-600 leading-relaxed">
              Scan the QR code to share directly — your personal accounts and private chats never touch the shared PC.
            </span>
          </div>
        </div>

        <div className="flex items-start space-x-3 bg-white p-4 rounded-2xl border border-amber-200/80 shadow-sm">
          <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-slate-900 block mb-0.5">Temporary Session</span>
            <span className="text-slate-600 leading-relaxed">
              Each QR session and optional phone pairing stays isolated and expires automatically after 10 minutes.
            </span>
          </div>
        </div>

        <div className="flex items-start space-x-3 bg-white p-4 rounded-2xl border border-rose-200/80 shadow-sm">
          <div className="p-2 rounded-xl bg-rose-100 text-rose-600 shrink-0">
            <Trash2 className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-slate-900 block mb-0.5">Auto-Cleanup</span>
            <span className="text-slate-600 leading-relaxed">
              All shared files and phone links are permanently wiped when the timer ends or you close the session.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
