import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Header } from '../components/Header.js';
import { getSessionInfo, notifyPhoneConnected, uploadFiles } from '../services/api.js';
import { SessionData, FileItem } from '../types/index.js';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  FileCode,
  FileSpreadsheet,
  File,
  X,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Lock,
  Smartphone,
  FolderDown,
  HelpCircle,
  Sparkles
} from 'lucide-react';

export const MobileUpload: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [session, setSession] = useState<SessionData | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
  const [uploadedFiles, setUploadedFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showWaGuide, setShowWaGuide] = useState<boolean>(true);

  useEffect(() => {
    if (!token) {
      setInitError('Invalid upload link or missing token.');
      setLoading(false);
      return;
    }

    const initMobileUpload = async () => {
      setLoading(true);
      setInitError(null);
      try {
        const sessionData = await getSessionInfo(token);
        setSession(sessionData);

        if (sessionData.isExpired) {
          setInitError('This QR code session has expired. Please scan the new QR code displayed on the computer.');
        } else {
          await notifyPhoneConnected(token).catch(() => {});
        }
      } catch (err: any) {
        setInitError(err.message || 'This QR code has expired or is invalid. Please scan a new QR code.');
      } finally {
        setLoading(false);
      }
    };

    initMobileUpload();
  }, [token]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);

      const blockedExts = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.js', '.vbs', '.msi'];
      const validFiles = newFiles.filter((f) => {
        const ext = `.${f.name.split('.').pop()?.toLowerCase()}`;
        return !blockedExts.includes(ext);
      });

      if (validFiles.length < newFiles.length) {
        alert('Executable files (.exe, .js, .bat) are blocked for security reasons.');
      }

      setSelectedFiles((prev) => [...prev, ...validFiles]);
      setUploadSuccess(false);
      setUploadError(null);
      e.target.value = '';
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setUploadError(null);
  };

  const handleUpload = async () => {
    if (!token || selectedFiles.length === 0) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    try {
      const result = await uploadFiles(token, selectedFiles, (percent) => {
        setUploadProgress(percent);
      });

      setUploadedFiles(result.files);
      setUploadSuccess(true);
      setSelectedFiles([]);
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return <FileText className="w-5 h-5 text-[#e63946]" />;
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) return <ImageIcon className="w-5 h-5 text-amber-600" />;
    if (['doc', 'docx'].includes(ext || '')) return <FileText className="w-5 h-5 text-sky-600" />;
    if (['ppt', 'pptx'].includes(ext || '')) return <FileSpreadsheet className="w-5 h-5 text-orange-600" />;
    if (ext === 'txt') return <FileCode className="w-5 h-5 text-emerald-600" />;
    return <File className="w-5 h-5 text-[#5a4239]" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-full border-4 border-[#ffd166] border-t-[#e63946] animate-spin mb-4" />
        <p className="font-bold text-[#2b1d19] text-sm">Connecting to ShinchanIt PC Session...</p>
      </div>
    );
  }

  if (initError || !session) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header isMobile />
        <main className="flex-1 max-w-md mx-auto px-4 py-12 flex items-center justify-center w-full">
          <div className="comic-card rounded-3xl p-6 text-center w-full space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#ffe4e6] text-[#e63946] flex items-center justify-center mx-auto border-2 border-[#2b1d19]">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-display font-bold text-[#2b1d19]">QR Code Expired</h2>
            <p className="text-xs font-bold text-[#5a4239] leading-relaxed">
              {initError || 'This QR token is no longer active.'}
            </p>
            <div className="pt-2 text-xs font-bold text-[#2b1d19] bg-[#fef3c7] p-3 rounded-xl border-2 border-[#2b1d19]">
              Please check the PC screen and scan the newly generated QR code.
            </div>
          </div>
        </main>
      </div>
    );
  }

  const ACCEPT_TYPES =
    'application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/*,text/plain,.pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.txt';

  return (
    <div className="min-h-screen flex flex-col">
      <Header pcId={session.pcId} isMobile />

      <main className="flex-1 max-w-lg mx-auto px-4 py-6 w-full space-y-6">
        {/* Mobile Header Banner */}
        <div className="comic-card rounded-3xl p-6 text-center space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#d1fae5] text-[#2b1d19] border-2 border-[#2b1d19] text-xs font-extrabold">
            <Smartphone className="w-3.5 h-3.5 text-emerald-700" />
            <span>Connected to PC</span>
          </div>

          <h1 className="text-2xl font-display font-bold text-[#2b1d19] tracking-tight">
            Send Files via ShinchanIt
          </h1>
          <p className="text-xs font-bold text-[#5a4239]">
            Target PC: <strong className="text-[#e63946]">{session.pcId}</strong>
          </p>
        </div>

        {/* Upload Failure Alert Box */}
        {uploadError && (
          <div className="bg-[#ffe4e6] border-2 border-[#2b1d19] rounded-2xl p-4 text-[#9f1239] text-xs font-bold space-y-1 flex items-start space-x-3 shadow-comic-sm">
            <AlertTriangle className="w-5 h-5 text-[#e63946] shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold block">Upload Error</span>
              <span>{uploadError}</span>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {uploadSuccess && (
          <div className="bg-[#d1fae5] border-2 border-[#2b1d19] rounded-3xl p-5 text-[#2b1d19] space-y-2 text-center shadow-comic">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <h3 className="font-display font-bold text-lg">
              Files beamed to PC! ({uploadedFiles.length})
            </h3>
            <p className="text-xs font-bold text-[#065f46]">
              Your shared files & data are now available on <strong>{session.pcId}</strong>.
            </p>
          </div>
        )}

        {/* Accessible Native File Inputs */}
        <input
          id="main-file-input"
          type="file"
          onChange={handleFileSelect}
          multiple
          accept={ACCEPT_TYPES}
          style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}
        />

        <input
          id="whatsapp-file-input"
          type="file"
          onChange={handleFileSelect}
          multiple
          accept={ACCEPT_TYPES}
          style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 }}
        />

        {/* Select Files & WhatsApp Shortcut Buttons */}
        <div className="comic-card rounded-3xl p-6 space-y-3 text-center">
          <label
            htmlFor="main-file-input"
            className="w-full py-4 px-6 rounded-2xl bg-[#e63946] hover:bg-[#d62839] text-white font-display font-bold text-base comic-btn flex items-center justify-center space-x-2 cursor-pointer select-none"
          >
            <Plus className="w-5 h-5" />
            <span>Select Files from Phone</span>
          </label>

          <label
            htmlFor="whatsapp-file-input"
            className="w-full py-3.5 px-6 rounded-2xl bg-[#ffd166] hover:bg-[#fbbf24] text-[#2b1d19] font-extrabold text-sm comic-btn flex items-center justify-center space-x-2 cursor-pointer select-none"
          >
            <FolderDown className="w-4 h-4" />
            <span>Pick File Downloaded from WhatsApp</span>
          </label>

          <div className="pt-2">
            <button
              onClick={() => setShowWaGuide(!showWaGuide)}
              className="text-xs text-[#2b1d19] hover:text-[#e63946] font-extrabold inline-flex items-center space-x-1"
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-700" />
              <span>{showWaGuide ? 'Hide Tip' : 'How to find WhatsApp documents fast'}</span>
            </button>

            {showWaGuide && (
              <div className="mt-3 p-4 rounded-2xl bg-[#fef3c7] border-2 border-[#2b1d19] text-left text-xs text-[#2b1d19] space-y-2">
                <p className="font-extrabold flex items-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#e63946]" />
                  <span>Quick File Retrieval:</span>
                </p>
                <ol className="list-decimal list-inside space-y-1 text-[11px] font-bold text-[#5a4239] leading-relaxed">
                  <li>Tap the yellow <strong>"Pick File Downloaded from WhatsApp"</strong> button above.</li>
                  <li>Choose <strong>Recent</strong> or <strong>Documents</strong> at the top of the picker.</li>
                  <li>Or use the <strong>WhatsApp Bot</strong> tab on the PC screen to forward directly in chat!</li>
                </ol>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#5a4239] font-bold pt-1">
            Supported: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, WEBP, TXT
          </p>
        </div>

        {/* Queue of Selected Files */}
        {selectedFiles.length > 0 && (
          <div className="comic-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[#2b1d19]/15 pb-3">
              <h3 className="font-display font-bold text-[#2b1d19] text-base">
                Selected Files ({selectedFiles.length})
              </h3>
              <button
                onClick={() => setSelectedFiles([])}
                className="text-xs text-[#e63946] hover:underline font-extrabold"
              >
                Clear all
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {selectedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#fff8e7] border-2 border-[#2b1d19] text-xs"
                >
                  <div className="flex items-center space-x-3 min-w-0 pr-2">
                    <div className="p-2 rounded-xl bg-white border-2 border-[#2b1d19] shrink-0">
                      {getFileIcon(file.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#2b1d19] truncate" title={file.name}>
                        {file.name}
                      </p>
                      <p className="text-[10px] text-[#5a4239] font-mono font-bold">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRemoveFile(idx)}
                    disabled={uploading}
                    className="p-1.5 rounded-lg text-[#5a4239] hover:text-[#e63946] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {uploading && (
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs font-extrabold text-[#2b1d19]">
                  <span>Beaming to PC...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-3 bg-[#fef3c7] rounded-full overflow-hidden border-2 border-[#2b1d19]">
                  <div
                    className="h-full bg-[#e63946] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={uploading}
              className="w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-base comic-btn flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <UploadCloud className="w-5 h-5" />
              <span>{uploading ? 'Transferring Files...' : 'Upload Files to PC'}</span>
            </button>
          </div>
        )}

        {/* Mobile Security Footer */}
        <div className="bg-[#2b1d19] text-[#fff8e7] rounded-3xl p-5 text-xs space-y-2 border-2 border-[#2b1d19] shadow-[0_4px_0_#e63946]">
          <div className="flex items-center space-x-2 text-[#ffd166] font-extrabold">
            <Lock className="w-4 h-4" />
            <span>Shiro-Guarded Privacy</span>
          </div>
          <p className="text-[11px] text-[#e7ceb5] leading-relaxed font-semibold">
            No personal account or WhatsApp login on the lab PC. Shared files and data stay inside this temporary session and auto-delete when you finish.
          </p>
        </div>
      </main>
    </div>
  );
};
