import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Header } from '../components/Header.js';
import { QRDisplay } from '../components/QRDisplay.js';
import { FileList } from '../components/FileList.js';
import { FilePreviewModal } from '../components/FilePreviewModal.js';
import { PrivacyBadge } from '../components/PrivacyBadge.js';
import { ConfirmModal } from '../components/ConfirmModal.js';
import { 
  createSession, 
  getSessionInfo,
  regenerateSession, 
  unpairWhatsappSession,
  uploadFiles,
  shareTextData,
  deleteSingleFile, 
  deleteAllFiles 
} from '../services/api.js';
import { getSocket, joinPCSessionRoom } from '../services/socket.js';
import { SessionData, FileItem, SessionStatus } from '../types/index.js';
import { printFileDirectly } from '../utils/printFile.js';
import { mergeFileLists } from '../utils/mergeFiles.js';

export const PCSession: React.FC = () => {
  const [session, setSession] = useState<SessionData | null>(null);
  const [status, setStatus] = useState<SessionStatus>('WAITING');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [whatsappLinked, setWhatsappLinked] = useState<boolean>(false);
  const [pairedPhoneMasked, setPairedPhoneMasked] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshingFiles, setIsRefreshingFiles] = useState<boolean>(false);
  const [pcSending, setPcSending] = useState<boolean>(false);
  const [pcUploadProgress, setPcUploadProgress] = useState<number>(0);
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState<boolean>(false);
  const [clearingAll, setClearingAll] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const deletedFileIdsRef = useRef<Set<string>>(new Set());

  const initSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    deletedFileIdsRef.current.clear();
    try {
      const data = await createSession();
      setSession(data);
      setStatus(data.status || 'WAITING');
      setWhatsappLinked(Boolean(data.whatsappLinked));
      setPairedPhoneMasked(data.pairedPhoneMasked ?? null);
      setFiles([]);
      joinPCSessionRoom(data.token);
    } catch (err: any) {
      setError(err.message || 'Failed to initialize session.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initSession();
  }, [initSession]);

  // Socket.io real-time sync
  useEffect(() => {
    if (!session) return;

    const socket = getSocket();

    const handlePhoneConnected = (data: { pcId: string; pairedPhoneMasked?: string | null; via?: 'web' | 'whatsapp' }) => {
      setStatus((prev) => (prev === 'WAITING' ? 'CONNECTED' : prev));
      if (data.via === 'whatsapp' || data.pairedPhoneMasked) {
        setWhatsappLinked(true);
        if (data.pairedPhoneMasked) {
          setPairedPhoneMasked(data.pairedPhoneMasked);
        }
      }
    };

    const handlePhoneDisconnected = () => {
      setWhatsappLinked(false);
      setPairedPhoneMasked(null);
      setStatus((prev) => (files.length === 0 && prev === 'CONNECTED' ? 'WAITING' : prev));
    };

    const handleFilesReceived = (data: { files: FileItem[]; totalFiles: number }) => {
      if (data.files.length === 0) {
        setFiles([]);
      } else {
        setFiles((prev) => mergeFileLists(prev, data.files, deletedFileIdsRef.current));
        setStatus('READY');
      }
    };

    const handleFileDeleted = (data: { fileId: string }) => {
      deletedFileIdsRef.current.add(data.fileId);
      setFiles((prev) => prev.filter((f) => f.id !== data.fileId));
    };

    const handleSessionExpired = () => {
      setStatus('EXPIRED');
      setWhatsappLinked(false);
      setPairedPhoneMasked(null);
    };

    const handleSessionClosed = () => {
      setStatus('CLOSED');
      setWhatsappLinked(false);
      setPairedPhoneMasked(null);
    };

    socket.on('phone_connected', handlePhoneConnected);
    socket.on('phone_disconnected', handlePhoneDisconnected);
    socket.on('files_received', handleFilesReceived);
    socket.on('file_deleted', handleFileDeleted);
    socket.on('session_expired', handleSessionExpired);
    socket.on('session_closed', handleSessionClosed);

    return () => {
      socket.off('phone_connected', handlePhoneConnected);
      socket.off('phone_disconnected', handlePhoneDisconnected);
      socket.off('files_received', handleFilesReceived);
      socket.off('file_deleted', handleFileDeleted);
      socket.off('session_expired', handleSessionExpired);
      socket.off('session_closed', handleSessionClosed);
    };
  }, [session, files.length]);

  // 2-second polling fallback for serverless deployments (paused while uploading)
  useEffect(() => {
    if (!session || status === 'EXPIRED' || status === 'CLOSED' || pcSending) return;

    const pollInterval = setInterval(async () => {
      try {
        const updated = await getSessionInfo(session.token);
        if (updated) {
          if (updated.files && Array.isArray(updated.files) && updated.files.length > 0) {
            const fetchedFiles = updated.files;
            setFiles((prevFiles) => {
              const merged = mergeFileLists(prevFiles, fetchedFiles, deletedFileIdsRef.current);
              return JSON.stringify(prevFiles) === JSON.stringify(merged) ? prevFiles : merged;
            });
          }
          if (updated.status && updated.status !== status && updated.status !== 'WAITING') {
            setStatus(updated.status);
          }
          if (updated.whatsappLinked) {
            setWhatsappLinked(true);
            setPairedPhoneMasked(updated.pairedPhoneMasked ?? null);
          }
        }
      } catch (e) {
        // Ignore transient polling errors
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [session, status, pcSending]);

  const handleManualRefreshFiles = async () => {
    if (!session) return;
    setIsRefreshingFiles(true);
    try {
      const updated = await getSessionInfo(session.token);
      if (updated) {
        if (updated.files && Array.isArray(updated.files) && updated.files.length > 0) {
          setFiles((prev) => mergeFileLists(prev, updated.files!, deletedFileIdsRef.current));
        }
        if (updated.status && updated.status !== status && updated.status !== 'WAITING') {
          setStatus(updated.status);
        }
        if (updated.whatsappLinked) {
          setWhatsappLinked(true);
          setPairedPhoneMasked(updated.pairedPhoneMasked ?? null);
        }
      }
    } catch (err: any) {
      console.error('Manual file refresh error:', err);
    } finally {
      setIsRefreshingFiles(false);
    }
  };

  const handleRegenerate = async () => {
    if (!session) return;
    setLoading(true);
    deletedFileIdsRef.current.clear();
    try {
      const data = await regenerateSession(session.token);
      setSession(data);
      setStatus('WAITING');
      setWhatsappLinked(false);
      setPairedPhoneMasked(null);
      setFiles([]);
      joinPCSessionRoom(data.token);
    } catch (err: any) {
      setError(err.message || 'Failed to regenerate session');
    } finally {
      setLoading(false);
    }
  };

  const handleUnpairWhatsapp = async () => {
    if (!session) return;
    try {
      const res = await unpairWhatsappSession(session.token);
      setWhatsappLinked(false);
      setPairedPhoneMasked(null);
      if (res.status) {
        setStatus(res.status as SessionStatus);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to disconnect WhatsApp phone');
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      deletedFileIdsRef.current.add(fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      await deleteSingleFile(fileId);
    } catch (err: any) {
      setError(err.message || 'Failed to delete file');
    }
  };

  const handleDeleteAll = () => {
    if (!session || files.length === 0) return;
    setConfirmClearAllOpen(true);
  };

  const handleConfirmDeleteAll = async () => {
    if (!session) return;
    setClearingAll(true);
    try {
      for (const f of files) {
        deletedFileIdsRef.current.add(f.id);
      }
      await deleteAllFiles(session.token);
      setFiles([]);
      setStatus(whatsappLinked ? 'CONNECTED' : 'WAITING');
      setConfirmClearAllOpen(false);
    } catch (err: any) {
      setError(err.message || 'Failed to delete all files');
    } finally {
      setClearingAll(false);
    }
  };

  const handleDownloadFile = (file: FileItem) => {
    const link = document.createElement('a');
    link.href = file.downloadUrl;
    link.download = file.originalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintFile = async (file: FileItem) => {
    try {
      const printed = await printFileDirectly(file);
      if (!printed) {
        setPreviewFile(file);
      }
    } catch {
      setPreviewFile(file);
    }
  };

  const handleDownloadFirst = () => {
    if (files.length === 0) return;
    handleDownloadFile(files[0]);
  };

  const handleSendFilesFromPC = async (selected: File[]) => {
    if (!session || selected.length === 0) return;
    const blockedExts = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.js', '.vbs', '.msi'];
    const valid = selected.filter((f) => !blockedExts.includes(`.${f.name.split('.').pop()?.toLowerCase()}`));
    if (valid.length < selected.length) {
      setError('Executable files (.exe, .js, .bat) are blocked for security reasons.');
    }
    if (valid.length === 0) return;

    setPcSending(true);
    setPcUploadProgress(0);
    setError(null);
    try {
      const result = await uploadFiles(session.token, valid, (pct) => setPcUploadProgress(pct), 'pc');
      const incoming = result.sessionFiles.length > 0 ? result.sessionFiles : result.files;
      setFiles((prev) => mergeFileLists(prev, incoming, deletedFileIdsRef.current));
      setStatus('READY');
    } catch (err: any) {
      setError(err.message || 'Failed to send file to phone.');
    } finally {
      setPcSending(false);
    }
  };

  const handleSendTextFromPC = async (text: string, title?: string) => {
    if (!session || !text.trim()) return;
    setPcSending(true);
    setError(null);
    try {
      const res = await shareTextData(session.token, text, 'pc', title);
      const incoming = res.files && res.files.length > 0 ? res.files : res.file ? [res.file] : [];
      if (incoming.length > 0) {
        setFiles((prev) => mergeFileLists(prev, incoming, deletedFileIdsRef.current));
        setStatus('READY');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send text data to phone.');
    } finally {
      setPcSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header pcId={session?.pcId} />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 shadow-sm text-rose-800 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Main Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: QR & WhatsApp Gateway */}
          <div className="lg:col-span-5">
            {loading || !session ? (
              <div className="comic-card rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[440px]">
                <div className="w-12 h-12 rounded-full border-4 border-sky-200 border-t-rose-500 animate-spin mb-4" />
                <p className="text-sm font-bold text-slate-600">
                  Starting ShinchanIt PC Session...
                </p>
              </div>
            ) : (
              <QRDisplay
                qrUrl={session.qrUrl}
                pcId={session.pcId}
                pin={session.pin}
                whatsappUrl={session.whatsappUrl}
                whatsappBotNumber={session.whatsappBotNumber}
                whatsappLinked={whatsappLinked}
                pairedPhoneMasked={pairedPhoneMasked}
                expiresAt={session.expiresAt}
                status={status}
                receivedCount={files.length}
                onRegenerate={handleRegenerate}
                onUnpairWhatsapp={handleUnpairWhatsapp}
                onRefreshSession={handleManualRefreshFiles}
              />
            )}
          </div>

          {/* Right Column: Received Files Dashboard */}
          <div className="lg:col-span-7 h-full">
            <FileList
              files={files}
              onPreview={(f) => setPreviewFile(f)}
              onPrint={handlePrintFile}
              onDownload={handleDownloadFile}
              onDelete={handleDeleteFile}
              onOpenFirst={handleDownloadFirst}
              onDeleteAll={handleDeleteAll}
              onRefresh={handleManualRefreshFiles}
              isRefreshing={isRefreshingFiles}
              onSendFilesFromPC={handleSendFilesFromPC}
              onSendTextFromPC={handleSendTextFromPC}
              pcSending={pcSending}
              pcUploadProgress={pcUploadProgress}
              sessionDisabled={!session || status === 'EXPIRED' || status === 'CLOSED'}
            />
          </div>
        </div>

        {/* Bottom Privacy Callout */}
        <PrivacyBadge />
      </main>

      {/* Preview Modal */}
      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownloadFile}
      />

      {/* Custom Clear All Confirmation Modal */}
      <ConfirmModal
        open={confirmClearAllOpen}
        title="Clear All Shared Files?"
        message={`This will permanently delete all ${files.length} shared file${files.length === 1 ? '' : 's'} and notes from this session for both PC and phone.`}
        confirmLabel="Yes, Delete All"
        cancelLabel="Keep Files"
        loading={clearingAll}
        onConfirm={handleConfirmDeleteAll}
        onCancel={() => setConfirmClearAllOpen(false)}
      />
    </div>
  );
};
