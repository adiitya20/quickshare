import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { SessionStatusIndicator } from './SessionStatusIndicator.js';
import { SessionStatus } from '../types/index.js';
import {
  RefreshCw,
  Clock,
  Monitor,
  Copy,
  Check,
  MessageSquare,
  QrCode,
  ExternalLink,
  Send,
  Unlink,
  Paperclip,
  ChevronDown,
  ChevronUp,
  Smartphone
} from 'lucide-react';
import { simulateWhatsappForward } from '../services/api.js';

interface QRDisplayProps {
  qrUrl: string;
  pcId: string;
  pin?: string;
  whatsappUrl?: string;
  whatsappBotNumber?: string;
  whatsappLinked?: boolean;
  pairedPhoneMasked?: string | null;
  expiresAt: string;
  status: SessionStatus;
  receivedCount: number;
  onRegenerate: () => void;
  onUnpairWhatsapp?: () => void;
  onRefreshSession?: () => void;
}

export const QRDisplay: React.FC<QRDisplayProps> = ({
  qrUrl,
  pcId,
  pin = '123456',
  whatsappUrl,
  whatsappBotNumber = '+14155238886',
  whatsappLinked = false,
  pairedPhoneMasked = null,
  expiresAt,
  status,
  receivedCount,
  onRegenerate,
  onUnpairWhatsapp,
  onRefreshSession
}) => {
  const [activeTab, setActiveTab] = useState<'qr' | 'whatsapp'>('qr');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [pinCopied, setPinCopied] = useState<boolean>(false);

  const [showSimulator, setShowSimulator] = useState<boolean>(false);
  const [simPhone, setSimPhone] = useState<string>('+919876543210');
  const [simText, setSimText] = useState<string>('');
  const [simSending, setSimSending] = useState<boolean>(false);
  const [simReply, setSimReply] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const target = new Date(expiresAt).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, Math.floor((target - now) / 1000));
      setTimeLeft(diff);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(qrUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPin = () => {
    navigator.clipboard.writeText(`PAIR ${pin}`);
    setPinCopied(true);
    setTimeout(() => setPinCopied(false), 2000);
  };

  const handleSimPair = async () => {
    setSimSending(true);
    setSimReply(null);
    try {
      const res = await simulateWhatsappForward({
        fromPhone: simPhone,
        message: `PAIR ${pin}`
      });
      setSimReply({ ok: true, text: res.replyText || res.message });
      onRefreshSession?.();
    } catch (e: any) {
      setSimReply({ ok: false, text: e.message || 'Pairing failed' });
    } finally {
      setSimSending(false);
    }
  };

  const handleSimUnpair = async () => {
    setSimSending(true);
    setSimReply(null);
    try {
      const res = await simulateWhatsappForward({
        fromPhone: simPhone,
        message: 'UNPAIR'
      });
      setSimReply({ ok: true, text: res.replyText || res.message });
      onRefreshSession?.();
    } catch (e: any) {
      setSimReply({ ok: false, text: e.message || 'Unpair failed' });
    } finally {
      setSimSending(false);
    }
  };

  const handleSimSendNote = async () => {
    if (!simText.trim()) return;
    setSimSending(true);
    setSimReply(null);
    try {
      const res = await simulateWhatsappForward({
        fromPhone: simPhone,
        textContent: simText.trim(),
        fileName: 'WhatsApp_Note.txt',
        mimeType: 'text/plain'
      });
      setSimReply({ ok: true, text: res.replyText || res.message });
      setSimText('');
      onRefreshSession?.();
    } catch (e: any) {
      setSimReply({ ok: false, text: e.message || 'Send failed' });
    } finally {
      setSimSending(false);
    }
  };

  const handleSimSendFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSimSending(true);
    setSimReply(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          resolve(result.includes(',') ? result.split(',')[1] : result);
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await simulateWhatsappForward({
        fromPhone: simPhone,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileBase64: base64
      });
      setSimReply({ ok: true, text: res.replyText || res.message });
      onRefreshSession?.();
    } catch (err: any) {
      setSimReply({ ok: false, text: err.message || 'File forward failed' });
    } finally {
      setSimSending(false);
      e.target.value = '';
    }
  };

  const isExpired = timeLeft === 0 || status === 'EXPIRED' || status === 'CLOSED';
  const cleanBotDigits = whatsappBotNumber.replace(/\D/g, '') || '14155238886';
  const resolvedWaLink = whatsappUrl || `https://wa.me/${cleanBotDigits}?text=${encodeURIComponent(`PAIR ${pin}`)}`;

  return (
    <div className="comic-card rounded-3xl p-6 md:p-7 text-center flex flex-col items-center justify-between relative overflow-hidden">
      {/* Mode Switcher Tabs: Primary Scan QR first, WhatsApp secondary */}
      <div className="w-full bg-slate-100 p-1.5 rounded-2xl border border-slate-200 flex items-center gap-1.5 mb-5">
        <button
          onClick={() => setActiveTab('qr')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
            activeTab === 'qr'
              ? 'bg-rose-500 text-white shadow-sm'
              : 'text-slate-700 hover:bg-white/70'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>Scan QR</span>
        </button>

        <button
          onClick={() => setActiveTab('whatsapp')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 ${
            activeTab === 'whatsapp'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-700 hover:bg-white/70'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>WhatsApp (Optional)</span>
        </button>
      </div>

      {activeTab === 'qr' ? (
        /* Primary Web Upload QR Mode */
        <>
          <div className="w-full mb-2">
            <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
              Scan QR to Connect
            </h2>
            <p className="text-xs font-bold text-slate-500 mt-1">
              Scan with your phone camera to connect and share files to <span className="text-rose-600">{pcId}</span>
            </p>
          </div>

          <div className="relative my-3 p-4 bg-gradient-to-br from-sky-50 via-white to-amber-50 border-2 border-sky-200 rounded-2xl shadow-sm">
            {isExpired ? (
              <div className="w-60 h-60 flex flex-col items-center justify-center p-5 bg-slate-50 rounded-xl text-center">
                <Clock className="w-11 h-11 text-rose-500 mb-3" />
                <p className="font-display font-bold text-slate-900 text-base">Session Expired</p>
                <p className="text-xs font-semibold text-slate-500 mb-4">
                  Files wiped! Generate a fresh QR code to continue.
                </p>
                <button
                  onClick={onRegenerate}
                  className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs comic-btn"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Generate New QR</span>
                </button>
              </div>
            ) : (
              <div className="relative bg-white p-2 rounded-xl border border-slate-100">
                <QRCodeSVG
                  value={qrUrl}
                  size={224}
                  level="H"
                  includeMargin={true}
                  className="rounded-lg"
                />
                {status === 'WAITING' && (
                  <div className="absolute inset-0 rounded-xl pointer-events-none border-2 border-amber-300 animate-pulse-ring" />
                )}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Optional WhatsApp Bot Gateway Mode */
        <div className="w-full space-y-4 text-left">
          {whatsappLinked ? (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    WhatsApp Linked ({pairedPhoneMasked || 'Phone'})
                  </p>
                  <p className="text-[11px] font-bold text-emerald-700">
                    Forward files in WhatsApp chat — they arrive here!
                  </p>
                </div>
              </div>
              {onUnpairWhatsapp && (
                <button
                  onClick={onUnpairWhatsapp}
                  className="shrink-0 inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 text-[11px] font-extrabold border border-rose-200"
                  title="Disconnect this phone from PC"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Unlink</span>
                </button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <h2 className="text-xl font-display font-bold text-slate-900">
                Link Phone via WhatsApp Bot
              </h2>
              <p className="text-xs font-bold text-slate-500 mt-0.5">
                Scan once to link your WhatsApp to <strong>{pcId}</strong> — zero PC login!
              </p>
            </div>
          )}

          {isExpired ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
              <Clock className="w-10 h-10 text-rose-500 mx-auto" />
              <p className="font-display font-bold text-base text-slate-900">Session Expired</p>
              <button
                onClick={onRegenerate}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-rose-500 text-white font-bold text-xs comic-btn"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Start Fresh Session</span>
              </button>
            </div>
          ) : (
            <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row items-center gap-4">
              <div className="p-2 bg-white rounded-xl border border-emerald-200 shadow-sm shrink-0">
                <QRCodeSVG
                  value={resolvedWaLink}
                  size={136}
                  level="M"
                  includeMargin={false}
                />
              </div>

              <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Or send this command to Bot:
                  </span>
                  <div className="mt-1 flex items-center justify-center sm:justify-start space-x-2">
                    <span className="text-lg font-mono font-extrabold text-amber-950 bg-amber-100 px-3 py-1 rounded-xl border border-amber-300 shadow-sm">
                      PAIR {pin}
                    </span>
                    <button
                      onClick={handleCopyPin}
                      className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm"
                      title="Copy PAIR command"
                    >
                      {pinCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <a
                  href={resolvedWaLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold comic-btn"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Open WhatsApp Chat</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <p className="text-[10px] font-bold text-slate-500">
                  Bot: <span className="font-mono">{whatsappBotNumber}</span>
                </p>
              </div>
            </div>
          )}

          <div className="bg-sky-50/70 p-3.5 rounded-2xl border border-sky-200 text-[11px] font-bold text-slate-700 space-y-1">
            <p className="text-xs font-extrabold text-sky-900">How WhatsApp sharing works:</p>
            <p>1. Scan QR (or message <span className="font-mono bg-white px-1 rounded border border-slate-200">PAIR {pin}</span>) — links only your phone to {pcId}.</p>
            <p>2. Forward any PDF, DOC, PPT, or photo in WhatsApp — it appears on the right immediately.</p>
            <p>3. Send <span className="font-mono bg-white px-1 rounded border border-slate-200">UNPAIR</span> or click Unlink when done.</p>
          </div>

          {/* Collapsible Multi-PC WhatsApp Simulator */}
          <div className="border border-slate-200 rounded-2xl bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSimulator(!showSimulator)}
              className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs font-extrabold text-slate-800"
            >
              <span>Test WhatsApp Multi-PC Flow (Simulator)</span>
              {showSimulator ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showSimulator && (
              <div className="p-3.5 space-y-2.5 text-xs border-t border-slate-200">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={simPhone}
                    onChange={(e) => setSimPhone(e.target.value)}
                    placeholder="Phone (+91...)"
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] font-bold outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={handleSimPair}
                    disabled={simSending || isExpired}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-[11px] border border-amber-300 disabled:opacity-50"
                  >
                    1. PAIR {pin}
                  </button>
                  <button
                    type="button"
                    onClick={handleSimUnpair}
                    disabled={simSending}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-[11px] border border-rose-200 disabled:opacity-50"
                  >
                    UNPAIR
                  </button>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="2. Send text note (no PIN needed after PAIR)..."
                    value={simText}
                    onChange={(e) => setSimText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSimSendNote()}
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={handleSimSendNote}
                    disabled={simSending || !simText.trim() || isExpired}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center space-x-1 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>

                <label className="w-full py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] flex items-center justify-center space-x-1.5 cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>2b. Attach & Forward Real File as {simPhone}</span>
                  <input
                    type="file"
                    onChange={handleSimSendFile}
                    disabled={simSending || isExpired}
                    className="hidden"
                  />
                </label>

                {simReply && (
                  <div
                    className={`p-2.5 rounded-xl border text-[11px] font-bold whitespace-pre-line ${
                      simReply.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {simReply.text}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Target PC & Timer Info */}
      <div className="w-full mt-5 space-y-3">
        <div className="flex items-center justify-between text-xs px-4 py-2.5 bg-sky-50 rounded-2xl font-extrabold border border-sky-200">
          <div className="flex items-center space-x-1.5 text-slate-800">
            <Monitor className="w-4 h-4 text-sky-600" />
            <span>PC: <strong>{pcId}</strong></span>
          </div>
          <div className={`flex items-center space-x-1 font-mono font-bold ${timeLeft < 120 ? 'text-rose-600 animate-pulse' : 'text-slate-700'}`}>
            <Clock className="w-3.5 h-3.5" />
            <span>Expires: {formatTimer(timeLeft)}</span>
          </div>
        </div>

        {/* Live Status Indicator */}
        <div className="pt-1 flex items-center justify-center">
          <SessionStatusIndicator
            status={status}
            receivedCount={receivedCount}
            whatsappLinked={whatsappLinked}
            pairedPhoneMasked={pairedPhoneMasked}
          />
        </div>

        {/* Controls */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-center space-x-3 text-xs font-extrabold">
          <button
            onClick={onRegenerate}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-slate-700 hover:bg-amber-100 transition-colors"
            title="Destroys active session, deletes files, and creates new QR"
          >
            <RefreshCw className="w-3.5 h-3.5 text-rose-500" />
            <span>New Session / QR</span>
          </button>

          <span className="text-slate-300">•</span>

          <button
            onClick={handleCopyUrl}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-slate-700 hover:bg-sky-50 transition-colors"
            title="Copy mobile upload link"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-sky-600" />
                <span>Copy Web Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
