import React from 'react';
import { Clock, Trash2, ShieldAlert } from 'lucide-react';
import { ShiroIcon } from './ShinchanMascot.js';

export const PrivacyBadge: React.FC = () => {
  return (
    <div className="bg-[#2b1d19] text-[#fff8e7] rounded-3xl p-6 border-[2.5px] border-[#2b1d19] shadow-[0_6px_0_#e63946]">
      <div className="flex items-center space-x-3 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-[#ffd166] flex items-center justify-center border-2 border-[#fff8e7] shrink-0">
          <ShiroIcon className="w-9 h-9" />
        </div>
        <div>
          <h3 className="font-display font-bold text-lg text-[#ffd166]">
            Shiro-Guarded Privacy
          </h3>
          <p className="text-xs text-[#f5dec3]">
            Zero personal logins & zero permanent file storage on shared PCs
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
        <div className="flex items-start space-x-2.5 bg-[#3d2923] p-3.5 rounded-2xl border-2 border-[#5c3e35]">
          <ShieldAlert className="w-4 h-4 text-[#6ee7b7] shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold text-[#fff8e7] block mb-0.5">No Personal Logins</span>
            <span className="text-[#e7ceb5]">Scan the QR code to share directly — your personal accounts and private chats never touch the shared PC.</span>
          </div>
        </div>

        <div className="flex items-start space-x-2.5 bg-[#3d2923] p-3.5 rounded-2xl border-2 border-[#5c3e35]">
          <Clock className="w-4 h-4 text-[#ffd166] shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold text-[#fff8e7] block mb-0.5">1-PC Phone Binding</span>
            <span className="text-[#e7ceb5]">Each PIN pairs only your phone to this PC for 10 minutes, then auto-unlinks.</span>
          </div>
        </div>

        <div className="flex items-start space-x-2.5 bg-[#3d2923] p-3.5 rounded-2xl border-2 border-[#5c3e35]">
          <Trash2 className="w-4 h-4 text-[#ff8fa3] shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold text-[#fff8e7] block mb-0.5">Auto-Cleanup</span>
            <span className="text-[#e7ceb5]">All files and phone links are permanently wiped when the timer ends or you close the session.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
