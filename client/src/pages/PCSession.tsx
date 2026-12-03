import React, { useEffect, useState, useCallback } from 'react';
import { Header } from '../components/Header.js';
import { QRDisplay } from '../components/QRDisplay.js';
import { FileList } from '../components/FileList.js';
import { FilePreviewModal } from '../components/FilePreviewModal.js';
import { PrivacyBadge } from '../components/PrivacyBadge.js';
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
  const [error, setError] = useState<string | null>(null);

  const initSession = useCallback(async () => {
    setLoading(true);
    setError(null);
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
      setFiles(data.files);
      setStatus('READY');
    };

    const handleFileDeleted = (data: { fileId: string }) => {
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

  // 2-second polling fallback for serverless deployments
  useEffect(() => {
    if (!session || status === 'EXPIRED' || status === 'CLOSED') return;

    const pollInterval = setInterval(async () => {
      try {
        const updated = await getSessionInfo(session.token);
        if (updated) {
          if (updated.files && Array.isArray(updated.files)) {
            const fetchedFiles = updated.files;
            setFiles((prevFiles) => {
              const currentJson = JSON.stringify(prevFiles);
              const fetchedJson = JSON.stringify(fetchedFiles);
              return currentJson === fetchedJson ? prevFiles : fetchedFiles;
            });
          }
          if (updated.status && updated.status !== status) {
            setStatus(updated.status);
          }
          setWhatsappLinked(Boolean(updated.whatsappLinked));
          setPairedPhoneMasked(updated.pairedPhoneMasked ?? null);
        }
      } catch (e) {
        // Ignore transient polling errors
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [session, status]);

  const handleManualRefreshFiles = async () => {
    if (!session) return;
    setIsRefreshingFiles(true);
    try {
      const updated = await getSessionInfo(session.token);
      if (updated) {
        if (updated.files && Array.isArray(updated.files)) {
          setFiles(updated.files);
        }
        if (updated.status && updated.status !== status) {
          setStatus(updated.status);
        }
        setWhatsappLinked(Boolean(updated.whatsappLinked));
        setPairedPhoneMasked(updated.pairedPhoneMasked ?? null);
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
      alert(err.message || 'Failed to disconnect WhatsApp phone');
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await deleteSingleFile(fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err: any) {
      alert(err.message || 'Failed to delete file');
    }
  };

  const handleDeleteAll = async () => {
    if (!session) return;
    if (!confirm('Are you sure you want to delete all uploaded files?')) return;
    try {
      await deleteAllFiles(session.token);
      setFiles([]);
      setStatus(whatsappLinked ? 'CONNECTED' : 'WAITING');
    } catch (err: any) {
      alert(err.message || 'Failed to delete all files');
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
      alert('Executable files (.exe, .js, .bat) are blocked for security reasons.');
    }
    if (valid.length === 0) return;

    setPcSending(true);
    setPcUploadProgress(0);
    setError(null);
    try {
      await uploadFiles(session.token, valid, (pct) => setPcUploadProgress(pct), 'pc');
      await handleManualRefreshFiles();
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
      if (res.files) {
        setFiles(res.files);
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
    </div>
  );
};
