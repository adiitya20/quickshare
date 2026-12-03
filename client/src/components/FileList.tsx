import React, { useState } from 'react';
import { FileItem, FileSender } from '../types/index.js';
import {
  FileText,
  Image as ImageIcon,
  FileCode,
  FileSpreadsheet,
  File,
  Download,
  Trash2,
  Eye,
  Printer,
  RefreshCw,
  Send,
  UploadCloud,
  Smartphone,
  Monitor,
  MessageSquare
} from 'lucide-react';

interface FileListProps {
  files: FileItem[];
  onPreview: (file: FileItem) => void;
  onPrint?: (file: FileItem) => void;
  onDownload: (file: FileItem) => void;
  onDelete: (fileId: string) => void;
  onOpenFirst: () => void;
  onDeleteAll: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onSendFilesFromPC?: (files: File[]) => Promise<void>;
  onSendTextFromPC?: (text: string, title?: string) => Promise<void>;
  pcSending?: boolean;
  pcUploadProgress?: number;
  sessionDisabled?: boolean;
}

export const FileList: React.FC<FileListProps> = ({
  files,
  onPreview,
  onPrint,
  onDownload,
  onDelete,
  onOpenFirst,
  onDeleteAll,
  onRefresh,
  isRefreshing = false,
  onSendFilesFromPC,
  onSendTextFromPC,
  pcSending = false,
  pcUploadProgress = 0,
  sessionDisabled = false
}) => {
  const [pcNote, setPcNote] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (mimeType: string, filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (mimeType.includes('pdf') || ext === 'pdf') {
      return <FileText className="w-5 h-5 text-rose-500" />;
    }
    if (mimeType.includes('image') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) {
      return <ImageIcon className="w-5 h-5 text-amber-500" />;
    }
    if (['doc', 'docx'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-sky-600" />;
    }
    if (['ppt', 'pptx'].includes(ext || '')) {
      return <FileSpreadsheet className="w-5 h-5 text-orange-500" />;
    }
    if (mimeType.includes('text') || ext === 'txt') {
      return <FileCode className="w-5 h-5 text-emerald-600" />;
    }
    return <File className="w-5 h-5 text-slate-500" />;
  };

  const renderSenderBadge = (sender: FileSender = 'mobile') => {
    if (sender === 'pc') {
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
          <Monitor className="w-3 h-3" />
          <span>PC → Phone</span>
        </span>
      );
    }
    if (sender === 'whatsapp') {
      return (
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
          <MessageSquare className="w-3 h-3" />
          <span>WhatsApp → PC</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-extrabold">
        <Smartphone className="w-3 h-3" />
        <span>Phone → PC</span>
      </span>
    );
  };

  const handlePCFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!onSendFilesFromPC || !e.target.files || e.target.files.length === 0) return;
    const selected = Array.from(e.target.files);
    e.target.value = '';
    await onSendFilesFromPC(selected);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (sessionDisabled || pcSending || !onSendFilesFromPC) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await onSendFilesFromPC(Array.from(e.dataTransfer.files));
    }
  };

  const handleSendNote = async () => {
    if (!onSendTextFromPC || !pcNote.trim() || pcSending || sessionDisabled) return;
    const textToSend = pcNote.trim();
    setPcNote('');
    await onSendTextFromPC(textToSend);
  };

  return (
    <div
      className={`comic-card rounded-3xl overflow-hidden flex flex-col h-full transition-colors ${
        isDragging ? 'ring-4 ring-rose-400 bg-rose-50/30' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!sessionDisabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      {/* Header */}
      <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-sky-50/70 via-white to-amber-50/60">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <span>Two-Way Shared Files & Data</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold border border-amber-300">
              {files.length}
            </span>
          </h2>
          <p className="text-xs font-bold text-slate-500 mt-1">
            Share files or notes between PC and phone in real time
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white hover:bg-sky-50 text-slate-700 text-xs font-extrabold border border-slate-200 shadow-sm disabled:opacity-50"
              title="Refresh shared files list"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-rose-500' : 'text-slate-600'}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          )}

          {files.length > 0 && (
            <>
              <button
                onClick={onOpenFirst}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold comic-btn"
              >
                <Download className="w-4 h-4" />
                <span>Download Latest</span>
              </button>

              <button
                onClick={onDeleteAll}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold border border-rose-200"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear All</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* PC -> Mobile Quick Share Bar */}
      {(onSendFilesFromPC || onSendTextFromPC) && (
        <div className="p-4 sm:px-6 bg-sky-50/60 border-b border-slate-200 space-y-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {onSendFilesFromPC && (
              <label
                className={`inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold comic-btn shrink-0 cursor-pointer ${
                  sessionDisabled || pcSending ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>{pcSending ? `Sending (${pcUploadProgress}%)...` : 'Send File from PC to Phone'}</span>
                <input
                  type="file"
                  multiple
                  onChange={handlePCFileInput}
                  disabled={sessionDisabled || pcSending}
                  className="hidden"
                />
              </label>
            )}

            {onSendTextFromPC && (
              <div className="flex-1 flex items-center space-x-2">
                <input
                  type="text"
                  value={pcNote}
                  onChange={(e) => setPcNote(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendNote()}
                  disabled={sessionDisabled || pcSending}
                  placeholder="Or paste text, link, or code snippet to send to phone..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={handleSendNote}
                  disabled={sessionDisabled || pcSending || !pcNote.trim()}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center space-x-1.5 disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </div>
            )}
          </div>
          <p className="text-[11px] font-semibold text-slate-500">
            Tip: Drag & drop files anywhere on this panel to send them to your connected phone, or scan the QR on the left to send from phone to PC.
          </p>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-x-auto">
        {files.length === 0 ? (
          <div className="p-8 sm:p-10 text-center flex flex-col items-center justify-center min-h-[320px]">
            <div className="w-64 sm:w-72 rounded-2xl overflow-hidden border-2 border-amber-200 shadow-md mb-5">
              <img
                src="/shinchan-desk.jpg"
                alt="Shinchan waiting at his laptop for shared files"
                className="w-full h-36 sm:h-40 object-cover"
              />
            </div>
            <h3 className="text-lg font-display font-bold text-slate-900">
              Ready for Two-Way File & Data Share!
            </h3>
            <p className="text-xs font-semibold text-slate-500 max-w-md mt-1.5 mb-5">
              Scan the QR code on the left to send files from phone to PC, or use the bar above to send files and notes from this PC to your phone.
            </p>
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-extrabold border border-sky-200 shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Checking for shared files...' : 'Check Shared Files'}</span>
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 font-extrabold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-6">File / Data</th>
                <th className="py-3.5 px-4 text-right">Size</th>
                <th className="py-3.5 px-4 text-center">Direction</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {files.map((file) => (
                <tr key={file.id} className="hover:bg-sky-50/40 transition-colors group">
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
                        {getFileIcon(file.mimeType, file.originalName)}
                      </div>
                      <div className="min-w-0 max-w-xs sm:max-w-md">
                        <p className="font-extrabold text-slate-900 truncate" title={file.originalName}>
                          {file.originalName}
                        </p>
                        <p className="text-[11px] font-bold text-slate-400">
                          {new Date(file.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-4 text-right font-mono font-bold text-slate-600 text-xs">
                    {formatFileSize(file.size)}
                  </td>

                  <td className="py-4 px-4 text-center whitespace-nowrap">
                    {renderSenderBadge(file.sender)}
                  </td>

                  <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => onPreview(file)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold border border-slate-200 shadow-sm"
                      title="Preview or copy data"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Preview</span>
                    </button>

                    {onPrint && (
                      <button
                        onClick={() => onPrint(file)}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-extrabold border border-sky-200 shadow-sm"
                        title="Print directly"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Print</span>
                      </button>
                    )}

                    <button
                      onClick={() => onDownload(file)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold comic-btn"
                      title="Download to PC"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>

                    <button
                      onClick={() => onDelete(file.id)}
                      className="inline-flex items-center space-x-1 p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete permanently"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
