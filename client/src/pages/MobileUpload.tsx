import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Header } from '../components/Header.js';
import { FilePreviewModal } from '../components/FilePreviewModal.js';
import {
  getSessionInfo,
  notifyPhoneConnected,
  uploadFiles,
  shareTextData
} from '../services/api.js';
import { getSocket, joinPCSessionRoom } from '../services/socket.js';
import { SessionData, FileItem } from '../types/index.js';
import { mergeFileLists } from '../utils/mergeFiles.js';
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
  Download,
  Eye,
  Send,
  Monitor,
  RefreshCw,
  Printer
} from 'lucide-react';
import { printFileDirectly } from '../utils/printFile.js';

export const MobileUpload: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [session, setSession] = useState<SessionData | null>(null);
  const [sessionFiles, setSessionFiles] = useState<FileItem[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [noteText, setNoteText] = useState<string>('');
  const [sendingNote, setSendingNote] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const deletedFileIdsRef = useRef<Set<string>>(new Set());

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
        setSessionFiles(sessionData.files || []);

        if (sessionData.isExpired) {
          setInitError('This QR code session has expired. Please scan the new QR code displayed on the computer.');
        } else {
          joinPCSessionRoom(token);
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

  // Real-time Socket.io listeners so PC -> Mobile updates arrive instantly
  useEffect(() => {
    if (!token || !session || session.isExpired) return;
    const socket = getSocket();

    const handleFilesReceived = (data: { files: FileItem[] }) => {
      if (data.files.length === 0) {
        setSessionFiles([]);
      } else {
        setSessionFiles((prev) => mergeFileLists(prev, data.files, deletedFileIdsRef.current));
      }
    };

    const handleFileDeleted = (data: { fileId: string }) => {
      deletedFileIdsRef.current.add(data.fileId);
      setSessionFiles((prev) => prev.filter((f) => f.id !== data.fileId));
    };

    const handleSessionExpired = () => {
      setInitError('This sharing session has expired.');
    };

    const handleSessionClosed = () => {
      setInitError('This sharing session was closed on the PC.');
    };

    socket.on('files_received', handleFilesReceived);
    socket.on('file_deleted', handleFileDeleted);
    socket.on('session_expired', handleSessionExpired);
    socket.on('session_closed', handleSessionClosed);

    return () => {
      socket.off('files_received', handleFilesReceived);
      socket.off('file_deleted', handleFileDeleted);
      socket.off('session_expired', handleSessionExpired);
      socket.off('session_closed', handleSessionClosed);
    };
  }, [token, session]);

  // 2-second polling fallback for serverless deployments (paused while uploading)
  useEffect(() => {
    if (!token || !session || initError || uploading || sendingNote) return;

    const interval = setInterval(async () => {
      try {
        const updated = await getSessionInfo(token);
        if (updated.isExpired) {
          setInitError('This sharing session has expired.');
          return;
        }
        if (Array.isArray(updated.files) && updated.files.length > 0) {
          setSessionFiles((prev) => {
            const merged = mergeFileLists(prev, updated.files!, deletedFileIdsRef.current);
            return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
          });
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [token, session, initError, uploading, sendingNote]);

  const handleRefresh = async () => {
    if (!token) return;
    setRefreshing(true);
    try {
      const updated = await getSessionInfo(token);
      if (updated.files && updated.files.length > 0) {
        setSessionFiles((prev) => mergeFileLists(prev, updated.files!, deletedFileIdsRef.current));
      }
    } catch {
      // Ignore
    } finally {
      setRefreshing(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);

      const blockedExts = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.js', '.vbs', '.msi'];
      const validFiles = newFiles.filter((f) => {
        const ext = `.${f.name.split('.').pop()?.toLowerCase()}`;
        return !blockedExts.includes(ext);
      });

      setSelectedFiles((prev) => [...prev, ...validFiles]);
      setUploadSuccessMsg(null);
      if (validFiles.length < newFiles.length) {
        setUploadError('Executable files (.exe, .js, .bat) are blocked for security reasons.');
      } else {
        setUploadError(null);
      }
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
    setUploadSuccessMsg(null);

    try {
      const result = await uploadFiles(
        token,
        selectedFiles,
        (percent) => setUploadProgress(percent),
        'mobile'
      );
      const incoming = result.sessionFiles.length > 0 ? result.sessionFiles : result.files;
      setSessionFiles((prev) => mergeFileLists(prev, incoming, deletedFileIdsRef.current));
      setSelectedFiles([]);
      setUploadSuccessMsg(`${result.files.length} file(s) sent to ${session?.pcId || 'PC'}!`);
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSendNote = async () => {
    if (!token || !noteText.trim()) return;
    setSendingNote(true);
    setUploadError(null);
    setUploadSuccessMsg(null);
    try {
      const res = await shareTextData(token, noteText.trim(), 'mobile');
      const incoming = res.files && res.files.length > 0 ? res.files : res.file ? [res.file] : [];
      if (incoming.length > 0) {
        setSessionFiles((prev) => mergeFileLists(prev, incoming, deletedFileIdsRef.current));
      }
      setNoteText('');
      setUploadSuccessMsg(`Text data sent to ${session?.pcId || 'PC'}!`);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to send text data.');
    } finally {
      setSendingNote(false);
    }
  };

  const handleDownload = (file: FileItem) => {
    const link = document.createElement('a');
    link.href = file.downloadUrl;
    link.download = file.originalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return <FileText className="w-5 h-5 text-rose-500" />;
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) return <ImageIcon className="w-5 h-5 text-amber-500" />;
    if (['doc', 'docx'].includes(ext || '')) return <FileText className="w-5 h-5 text-sky-600" />;
    if (['ppt', 'pptx'].includes(ext || '')) return <FileSpreadsheet className="w-5 h-5 text-orange-500" />;
    if (ext === 'txt') return <FileCode className="w-5 h-5 text-emerald-600" />;
    return <File className="w-5 h-5 text-slate-500" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-full border-4 border-sky-200 border-t-rose-500 animate-spin mb-4" />
        <p className="font-bold text-slate-700 text-sm">Connecting to ShinchanIt PC Session...</p>
      </div>
    );
  }

  if (initError || !session) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header isMobile />
        <main className="flex-1 max-w-md mx-auto px-4 py-12 flex items-center justify-center w-full">
          <div className="comic-card rounded-3xl p-6 text-center w-full space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-display font-bold text-slate-900">Session Ended</h2>
            <p className="text-xs font-bold text-slate-600 leading-relaxed">
              {initError || 'This QR token is no longer active.'}
            </p>
            <div className="pt-2 text-xs font-bold text-slate-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
              Please check the PC screen and scan the newly generated QR code.
            </div>
          </div>
        </main>
      </div>
    );
  }

  const fromPCFiles = sessionFiles.filter((f) => f.sender === 'pc');
  const sentToPCFiles = sessionFiles.filter((f) => f.sender !== 'pc');

  const ACCEPT_TYPES =
    'application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/*,text/plain,.pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.txt';

  return (
    <div className="min-h-screen flex flex-col">
      <Header pcId={session.pcId} isMobile />

      <main className="flex-1 max-w-lg mx-auto px-4 py-6 w-full space-y-5">
        {/* Mobile Header Banner */}
        <div className="comic-card rounded-3xl p-5 text-center space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
            <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
            <span>Two-Way Share Connected</span>
          </div>

          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Phone ⇄ {session.pcId}
          </h1>
          <p className="text-xs font-bold text-slate-500">
            Send files or text to the PC, and receive files or notes sent from the PC
          </p>
        </div>

        {/* Received from PC Section */}
        <div className="comic-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 rounded-xl bg-amber-100 text-amber-800 border border-amber-200">
                <Monitor className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  From PC ({fromPCFiles.length})
                </h2>
                <p className="text-[11px] font-semibold text-slate-500">
                  Files & notes shared from {session.pcId} to your phone
                </p>
              </div>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-600 border border-slate-200"
              title="Check for files from PC"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-rose-500' : ''}`} />
            </button>
          </div>

          {fromPCFiles.length === 0 ? (
            <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-100 text-center text-xs font-semibold text-slate-500">
              Nothing sent from PC yet. Anything shared from the PC screen will appear right here automatically.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {fromPCFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs"
                >
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <div className="p-2 rounded-xl bg-white border border-amber-200 shrink-0">
                      {getFileIcon(file.originalName)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 truncate" title={file.originalName}>
                        {file.originalName}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono font-bold">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      onClick={() => setPreviewFile(file)}
                      className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
                      title="Preview / Copy"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => printFileDirectly(file).then((ok) => { if (!ok) setPreviewFile(file); })}
                      className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200"
                      title="Print directly"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDownload(file)}
                      className="inline-flex items-center space-x-1 px-2.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold"
                      title="Download to Phone"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alerts */}
        {uploadError && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-rose-800 text-xs font-bold space-y-1 flex items-start space-x-3 shadow-sm">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold block">Share Error</span>
              <span>{uploadError}</span>
            </div>
          </div>
        )}

        {uploadSuccessMsg && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-4 text-emerald-900 space-y-1 text-center shadow-sm">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <h3 className="font-display font-bold text-base">{uploadSuccessMsg}</h3>
            <p className="text-[11px] font-bold text-emerald-700">
              Available immediately on {session.pcId}.
            </p>
          </div>
        )}

        {/* Hidden Native File Inputs */}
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

        {/* Send to PC Section */}
        <div className="comic-card rounded-3xl p-5 space-y-3 text-center">
          <h2 className="font-display font-bold text-slate-900 text-base text-left">
            Send from Phone to PC
          </h2>

          <label
            htmlFor="main-file-input"
            className="w-full py-3.5 px-6 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-display font-bold text-base comic-btn flex items-center justify-center space-x-2 cursor-pointer select-none"
          >
            <Plus className="w-5 h-5" />
            <span>Select Files from Phone</span>
          </label>

          <label
            htmlFor="whatsapp-file-input"
            className="w-full py-3 px-6 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-xs border border-amber-300 shadow-sm flex items-center justify-center space-x-2 cursor-pointer select-none"
          >
            <FolderDown className="w-4 h-4 text-amber-700" />
            <span>Pick Downloaded File</span>
          </label>

          {/* Quick Text / Link Note to PC */}
          <div className="pt-2 border-t border-slate-100 space-y-2 text-left">
            <p className="text-[11px] font-extrabold text-slate-600">
              Or send text, link, or code snippet to PC:
            </p>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendNote()}
                placeholder="Paste link or message..."
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={handleSendNote}
                disabled={sendingNote || !noteText.trim()}
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold inline-flex items-center space-x-1 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 font-bold pt-1">
            Supported: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, WEBP, TXT
          </p>
        </div>

        {/* Queue of Selected Files */}
        {selectedFiles.length > 0 && (
          <div className="comic-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-base">
                Ready to Send ({selectedFiles.length})
              </h3>
              <button
                onClick={() => setSelectedFiles([])}
                className="text-xs text-rose-600 hover:underline font-extrabold"
              >
                Clear all
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {selectedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <div className="flex items-center space-x-3 min-w-0 pr-2">
                    <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0">
                      {getFileIcon(file.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 truncate" title={file.name}>
                        {file.name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono font-bold">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRemoveFile(idx)}
                    disabled={uploading}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {uploading && (
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs font-extrabold text-slate-800">
                  <span>Beaming to PC...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div
                    className="h-full bg-rose-500 transition-all duration-300"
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
              <span>{uploading ? 'Transferring Files...' : 'Send Files to PC'}</span>
            </button>
          </div>
        )}

        {/* Sent to PC History */}
        {sentToPCFiles.length > 0 && (
          <div className="comic-card rounded-3xl p-5 space-y-2.5">
            <h3 className="font-display font-bold text-slate-900 text-sm">
              Sent to PC ({sentToPCFiles.length})
            </h3>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {sentToPCFiles.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <span className="font-bold text-slate-800 truncate pr-2">{f.originalName}</span>
                  <span className="text-[10px] font-extrabold text-emerald-700 shrink-0">Delivered ✓</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile Security Footer */}
        <div className="bg-gradient-to-br from-sky-50 to-white text-slate-800 rounded-3xl p-5 text-xs space-y-2 border-2 border-sky-200 shadow-md">
          <div className="flex items-center space-x-2 text-sky-900 font-extrabold">
            <Lock className="w-4 h-4 text-sky-600" />
            <span>Shiro-Guarded Privacy</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed font-semibold">
            No personal account or WhatsApp login on the shared PC. Shared files and data stay inside this temporary session and auto-delete when you finish.
          </p>
        </div>
      </main>

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
      />
    </div>
  );
};
