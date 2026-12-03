import React, { useEffect, useState } from 'react';
import { FileItem } from '../types/index.js';
import { X, Download, Printer, Copy, Check, FileText, Image as ImageIcon, FileCode, AlertCircle } from 'lucide-react';
import { printFileDirectly } from '../utils/printFile.js';

interface FilePreviewModalProps {
  file: FileItem | null;
  onClose: () => void;
  onDownload: (file: FileItem) => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({ file, onClose, onDownload }) => {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  useEffect(() => {
    if (file && (file.mimeType.includes('text') || file.originalName.endsWith('.txt'))) {
      setLoadingText(true);
      fetch(file.previewUrl)
        .then((res) => res.text())
        .then((text) => {
          setTextContent(text);
          setLoadingText(false);
        })
        .catch(() => {
          setTextContent('Failed to load text content.');
          setLoadingText(false);
        });
    } else {
      setTextContent(null);
    }
    setCopiedText(false);
  }, [file]);

  if (!file) return null;

  const ext = file.originalName.split('.').pop()?.toLowerCase();
  const isPdf = (file.mimeType || '').toLowerCase().includes('pdf') || ext === 'pdf';
  const isImage = (file.mimeType || '').toLowerCase().includes('image') || ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'jfif'].includes(ext || '');
  const isText = (file.mimeType || '').toLowerCase().includes('text') || ext === 'txt';
  const isOfficeDoc = ['doc', 'docx', 'ppt', 'pptx'].includes(ext || '');

  const handleCopyText = () => {
    if (!textContent) return;
    navigator.clipboard.writeText(textContent);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm">
      <div className="comic-card rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-sky-50 via-white to-amber-50">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0 shadow-sm">
              {isPdf && <FileText className="w-6 h-6 text-rose-500" />}
              {isImage && <ImageIcon className="w-6 h-6 text-amber-500" />}
              {isText && <FileCode className="w-6 h-6 text-emerald-600" />}
              {isOfficeDoc && <FileText className="w-6 h-6 text-sky-600" />}
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg truncate">
                {file.originalName}
              </h3>
              <p className="text-xs font-bold text-slate-500">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.mimeType}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {isText && textContent && (
              <button
                onClick={handleCopyText}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-xs border border-amber-300"
              >
                {copiedText ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedText ? 'Copied!' : 'Copy Data'}</span>
              </button>
            )}

            {(isPdf || isImage || isText) && (
              <button
                onClick={() => printFileDirectly(file)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 font-extrabold text-xs border border-sky-200"
                title="Print directly"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
            )}

            <button
              onClick={() => onDownload(file)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-xs comic-btn"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body Preview Area */}
        <div className="flex-1 bg-slate-900 overflow-auto p-4 flex items-center justify-center min-h-[400px]">
          {isPdf && (
            <iframe
              src={`${file.previewUrl}#toolbar=1`}
              className="w-full h-[65vh] rounded-xl border border-slate-700 shadow-lg bg-white"
              title={file.originalName}
            />
          )}

          {isImage && (
            <div className="max-h-[65vh] flex items-center justify-center">
              <img
                src={file.previewUrl}
                alt={file.originalName}
                className="max-h-[65vh] max-w-full object-contain rounded-xl shadow-xl"
              />
            </div>
          )}

          {isText && (
            <div className="w-full h-[65vh] bg-slate-950 text-slate-100 p-6 rounded-xl font-mono text-xs overflow-auto border border-slate-800 leading-relaxed">
              {loadingText ? (
                <div className="flex items-center justify-center h-full text-slate-400">
                  Loading shared text data...
                </div>
              ) : (
                <pre className="whitespace-pre-wrap font-mono">{textContent}</pre>
              )}
            </div>
          )}

          {isOfficeDoc && (
            <div className="bg-slate-800 text-slate-100 p-8 rounded-2xl max-w-md text-center border border-slate-700 shadow-2xl">
              <AlertCircle className="w-12 h-12 text-amber-400 mx-auto mb-4" />
              <h4 className="font-display font-bold text-lg mb-2">Office Document Ready</h4>
              <p className="text-xs text-slate-300 mb-6 leading-relaxed">
                Word and PowerPoint files open in your desktop app. Download the file directly to this PC.
              </p>
              <div className="flex justify-center space-x-3">
                <a
                  href={file.downloadUrl}
                  download={file.originalName}
                  className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-xs comic-btn"
                >
                  <Download className="w-4 h-4" />
                  <span>Download File to PC</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs font-bold text-slate-500">
          <span>Preview, copy text data, or download shared files directly to this PC.</span>
          <button
            onClick={onClose}
            className="font-extrabold text-slate-700 hover:text-slate-900"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
