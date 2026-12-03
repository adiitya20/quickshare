import React from 'react';
import { FileItem } from '../types/index.js';
import {
  FileText,
  Image as ImageIcon,
  FileCode,
  FileSpreadsheet,
  File,
  Download,
  Trash2,
  Eye,
  CheckCircle,
  RefreshCw
} from 'lucide-react';

interface FileListProps {
  files: FileItem[];
  onPreview: (file: FileItem) => void;
  onDownload: (file: FileItem) => void;
  onDelete: (fileId: string) => void;
  onOpenFirst: () => void;
  onDeleteAll: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const FileList: React.FC<FileListProps> = ({
  files,
  onPreview,
  onDownload,
  onDelete,
  onOpenFirst,
  onDeleteAll,
  onRefresh,
  isRefreshing = false
}) => {
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (mimeType: string, filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (mimeType.includes('pdf') || ext === 'pdf') {
      return <FileText className="w-5 h-5 text-[#e63946]" />;
    }
    if (mimeType.includes('image') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) {
      return <ImageIcon className="w-5 h-5 text-amber-600" />;
    }
    if (['doc', 'docx'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-sky-600" />;
    }
    if (['ppt', 'pptx'].includes(ext || '')) {
      return <FileSpreadsheet className="w-5 h-5 text-orange-600" />;
    }
    if (mimeType.includes('text') || ext === 'txt') {
      return <FileCode className="w-5 h-5 text-emerald-600" />;
    }
    return <File className="w-5 h-5 text-[#5a4239]" />;
  };

  return (
    <div className="comic-card rounded-3xl overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="p-6 border-b-2 border-[#2b1d19] flex flex-wrap items-center justify-between gap-4 bg-[#fef3c7]/65">
        <div>
          <h2 className="text-xl font-display font-bold text-[#2b1d19] tracking-tight flex items-center space-x-2">
            <span>Shared Files & Data</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ffd166] text-[#2b1d19] font-extrabold border-2 border-[#2b1d19]">
              {files.length}
            </span>
          </h2>
          <p className="text-xs font-bold text-[#5a4239] mt-1">
            Files & notes sent from WhatsApp or phone arrive here in real time
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#fff3c4] text-[#2b1d19] text-xs font-extrabold border-2 border-[#2b1d19] shadow-comic-sm disabled:opacity-50"
              title="Refresh shared files list"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#e63946]' : 'text-[#2b1d19]'}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          )}

          {files.length > 0 && (
            <>
              <button
                onClick={onOpenFirst}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#e63946] hover:bg-[#d62839] text-white text-xs font-extrabold comic-btn"
              >
                <Download className="w-4 h-4" />
                <span>Download Latest</span>
              </button>

              <button
                onClick={onDeleteAll}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#ffe4e6] hover:bg-[#fecdd3] text-[#9f1239] text-xs font-extrabold border-2 border-[#2b1d19] shadow-comic-sm"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear All</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-x-auto">
        {files.length === 0 ? (
          <div className="p-8 sm:p-10 text-center flex flex-col items-center justify-center min-h-[360px]">
            <div className="w-64 sm:w-72 rounded-2xl overflow-hidden border-2 border-[#2b1d19] shadow-comic mb-5">
              <img
                src="/shinchan-desk.jpg"
                alt="Shinchan waiting at his laptop for shared files"
                className="w-full h-36 sm:h-40 object-cover"
              />
            </div>
            <h3 className="text-lg font-display font-bold text-[#2b1d19]">
              Ready to Receive Files & Data!
            </h3>
            <p className="text-xs font-bold text-[#5a4239] max-w-md mt-1.5 mb-5">
              Scan the QR code on the left with your phone camera to connect and share PDFs, documents, images, or notes — or switch to the WhatsApp tab.
            </p>
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#fff3c4] hover:bg-[#ffd166] text-[#2b1d19] text-xs font-extrabold comic-btn"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Checking for shared files...' : 'Check Received Files'}</span>
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#fff8e7] text-[#5a4239] font-extrabold border-b-2 border-[#2b1d19] uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-6">File / Data</th>
                <th className="py-3.5 px-4 text-right">Size</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#2b1d19]/10">
              {files.map((file) => (
                <tr key={file.id} className="hover:bg-[#fef3c7]/40 transition-colors group">
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 rounded-xl bg-[#fff8e7] border-2 border-[#2b1d19] shrink-0">
                        {getFileIcon(file.mimeType, file.originalName)}
                      </div>
                      <div className="min-w-0 max-w-xs sm:max-w-md">
                        <p className="font-extrabold text-[#2b1d19] truncate" title={file.originalName}>
                          {file.originalName}
                        </p>
                        <p className="text-[11px] font-bold text-[#5a4239]">
                          Received {new Date(file.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-4 text-right font-mono font-bold text-[#5a4239] text-xs">
                    {formatFileSize(file.size)}
                  </td>

                  <td className="py-4 px-4 text-center">
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#d1fae5] text-[#065f46] border-2 border-[#2b1d19] text-[11px] font-extrabold">
                      <CheckCircle className="w-3 h-3 text-emerald-700" />
                      <span>Ready</span>
                    </span>
                  </td>

                  <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => onPreview(file)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white hover:bg-[#fef3c7] text-[#2b1d19] text-xs font-extrabold border-2 border-[#2b1d19] shadow-comic-sm"
                      title="Preview file or data"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Preview</span>
                    </button>

                    <button
                      onClick={() => onDownload(file)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-[#e63946] hover:bg-[#d62839] text-white text-xs font-extrabold comic-btn"
                      title="Download to PC"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>

                    <button
                      onClick={() => onDelete(file.id)}
                      className="inline-flex items-center space-x-1 p-1.5 rounded-xl text-[#5a4239] hover:text-[#e63946] hover:bg-[#ffe4e6] border-2 border-transparent hover:border-[#2b1d19] transition-colors"
                      title="Delete file permanently"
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
