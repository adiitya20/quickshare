import React, { useEffect } from 'react';
import { Trash2, AlertTriangle, X } from 'lucide-react';
import { ShiroIcon } from './ShinchanMascot.js';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Yes, Delete All',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
      onClick={() => {
        if (!loading) onCancel();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="bg-white rounded-3xl border-2 border-sky-200 shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Header */}
        <div className="px-6 pt-6 pb-4 bg-gradient-to-r from-rose-50 via-amber-50 to-sky-50 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 shrink-0 shadow-sm ${
                variant === 'danger'
                  ? 'bg-rose-100 text-rose-600 border-rose-200'
                  : 'bg-amber-100 text-amber-700 border-amber-200'
              }`}
            >
              {variant === 'danger' ? <Trash2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
            </div>
            <div>
              <h3 id="confirm-modal-title" className="font-display font-bold text-lg text-slate-900 leading-snug">
                {title}
              </h3>
              <p className="text-[11px] font-extrabold text-slate-500 mt-0.5 flex items-center space-x-1">
                <span>ShinchanIt Session Cleanup</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white/80 transition-colors disabled:opacity-40"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="flex items-start space-x-3 bg-sky-50/70 border border-sky-100 rounded-2xl p-3.5">
            <ShiroIcon className="w-9 h-9 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
              {message}
            </p>
          </div>

          <div className="flex items-center justify-end space-x-2.5">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-extrabold border border-slate-200 shadow-sm disabled:opacity-50"
            >
              {cancelLabel}
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs sm:text-sm font-extrabold comic-btn inline-flex items-center space-x-2 disabled:opacity-60"
            >
              <Trash2 className="w-4 h-4" />
              <span>{loading ? 'Deleting...' : confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
