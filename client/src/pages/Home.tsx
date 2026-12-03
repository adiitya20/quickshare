import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header.js';
import { PrivacyBadge } from '../components/PrivacyBadge.js';
import { QrCode, Smartphone, FolderDown, ArrowRight, Monitor, Sparkles, Laptop } from 'lucide-react';

export const Home: React.FC = () => {
  const navigate = useNavigate();

  const handleStartPCSession = () => {
    navigate('/pc');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 w-full space-y-14">
        {/* Hero Section with Shinchan & Shiro Sunset Meadow Artwork */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-amber-100 border border-amber-300 shadow-sm text-amber-900 text-xs sm:text-sm font-extrabold">
              <Sparkles className="w-4 h-4 text-rose-500" />
              <span>ShinchanIt • Scan, Connect & Share</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-bold text-slate-900 tracking-tight leading-[1.06]">
              Scan QR, connect & share files.{' '}
              <span className="inline-block text-rose-500 underline decoration-amber-300 decoration-4 underline-offset-4">
                Zero login needed!
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-semibold max-w-2xl mx-auto lg:mx-0">
              Open <strong>ShinchanIt</strong> on any PC, scan the QR code with your phone camera to connect instantly, and share PDFs, notes, images, or data in seconds (with optional WhatsApp sharing too). No account login, and Shiro wipes everything when you finish!
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                onClick={handleStartPCSession}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-rose-500 to-red-500 hover:from-rose-600 hover:to-red-600 text-white font-display font-bold text-lg comic-btn"
              >
                <Monitor className="w-5 h-5" />
                <span>Start Sharing Session</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="comic-card rounded-3xl p-2.5 bg-gradient-to-br from-amber-100 via-sky-100 to-rose-100 rotate-1 hover:rotate-0 transition-transform">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <img
                  src="/shinchan-hero.jpg"
                  alt="Shinchan and Shiro relaxing on a sunset meadow"
                  className="w-full h-64 sm:h-72 object-cover"
                />
                <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-3.5 py-2 flex items-center justify-between text-xs font-extrabold text-slate-800 shadow-sm">
                  <span>Action Beam File Transfer!</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px]">
                    Instant QR Share
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Step Cards: Scan QR -> Connect -> Share */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Step 1 */}
          <div className="comic-card p-7 rounded-3xl relative overflow-hidden group hover:-translate-y-1 transition-transform">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-display font-bold text-xl mb-5 border border-amber-300 shadow-sm">
              1
            </div>
            <h3 className="text-xl font-display font-bold text-slate-900 mb-2 flex items-center space-x-2">
              <QrCode className="w-5 h-5 text-rose-500" />
              <span>1. Scan QR Code</span>
            </h3>
            <p className="text-sm text-slate-600 font-semibold leading-relaxed">
              Open <strong>ShinchanIt</strong> on any computer. A unique, temporary QR code appears right away for your session.
            </p>
          </div>

          {/* Step 2 */}
          <div className="comic-card p-7 rounded-3xl relative overflow-hidden group hover:-translate-y-1 transition-transform">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center font-display font-bold text-xl mb-5 border border-sky-300 shadow-sm">
              2
            </div>
            <h3 className="text-xl font-display font-bold text-slate-900 mb-2 flex items-center space-x-2">
              <Smartphone className="w-5 h-5 text-sky-600" />
              <span>2. Connect & Upload</span>
            </h3>
            <p className="text-sm text-slate-600 font-semibold leading-relaxed">
              Point your phone camera at the QR code to connect in one tap and pick your files or data — or optionally use the WhatsApp tab.
            </p>
          </div>

          {/* Step 3 */}
          <div className="comic-card p-7 rounded-3xl relative overflow-hidden group hover:-translate-y-1 transition-transform">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-display font-bold text-xl mb-5 border border-emerald-300 shadow-sm">
              3
            </div>
            <h3 className="text-xl font-display font-bold text-slate-900 mb-2 flex items-center space-x-2">
              <FolderDown className="w-5 h-5 text-emerald-600" />
              <span>3. Access & Download</span>
            </h3>
            <p className="text-sm text-slate-600 font-semibold leading-relaxed">
              Shared files and notes arrive on your PC screen in real time. Preview, copy, or download them — everything auto-cleans after!
            </p>
          </div>
        </div>

        {/* Study & Lab Desk Spotlight Banner using shinchan-desk.jpg */}
        <div className="comic-card rounded-3xl p-6 md:p-8 bg-gradient-to-br from-amber-50/90 via-white to-sky-50/80 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border-2 border-amber-200 shadow-md">
              <img
                src="/shinchan-desk.jpg"
                alt="Shinchan working on a laptop at his study desk with DSA, OS, CN, and Mathematics books"
                className="w-full h-64 sm:h-72 object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4 text-left">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-500 text-white text-xs font-extrabold shadow-sm">
              <Laptop className="w-3.5 h-3.5" />
              <span>Built for Shared PCs & Study Desks</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 leading-tight">
              Move code, PDFs, notes & data between phone and PC in 5 seconds.
            </h2>
            <p className="text-sm text-slate-600 font-semibold leading-relaxed">
              Whether you are working on DSA, OS, CN assignments or transferring project assets onto a shared computer, <strong>ShinchanIt</strong> keeps every user’s files strictly isolated to their own QR session.
            </p>
            <div>
              <button
                onClick={handleStartPCSession}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-extrabold text-sm comic-btn"
              >
                <span>Open PC Receiver</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Security & Privacy Section */}
        <PrivacyBadge />
      </main>

      <footer className="bg-white/80 border-t border-slate-200 py-7 mt-10 text-center text-xs font-bold text-slate-500">
        <p>© 2026 ShinchanIt — Instant QR File & Data Sharing Utility. Safe, fast, and login-free.</p>
      </footer>
    </div>
  );
};
