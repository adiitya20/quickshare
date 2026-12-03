import React, { useEffect, useState } from 'react';
import { FileItem } from '../types/index.js';
import { X, Download, Copy, Check, FileText, Image as ImageIcon, FileCode, AlertCircle } from 'lucide-react';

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
  const isPdf = file.mimeType.includes('pdf') || ext === 'pdf';
  const isImage = file.mimeType.includes('image') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext || '');
  const isText = file.mimeType.includes('text') || ext === 'txt';
  const isOfficeDoc = ['doc', 'docx', 'ppt', 'pptx'].includes(ext || '');

  const handleCopyText = () => {
    if (!textContent) return;
    navigator.clipboard.writeText(textContent);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2b1d19]/80 backdrop-blur-sm">
      <div className="comic-card rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b-2 border-[#2b1d19] flex items-center justify-between bg-[#fef3c7]">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="p-2 rounded-xl bg-white border-2 border-[#2b1d19] shrink-0">
              {isPdf && <FileText className="w-6 h-6 text-[#e63946]" />}
              {isImage && <ImageIcon className="w-6 h-6 text-amber-600" />}
              {isText && <FileCode className="w-6 h-6 text-emerald-600" />}
              {isOfficeDoc && <FileText className="w-6 h-6 text-sky-600" />}
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[#2b1d19] text-base sm:text-lg truncate">
                {file.originalName}
              </h3>
              <p className="text-xs font-bold text-[#5a4239]">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.mimeType}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {isText && textContent && (
              <button
                onClick={handleCopyText}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#ffd166] hover:bg-[#fbbf24] text-[#2b1d19] font-extrabold text-xs comic-btn"
              >
                {copiedText ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                <span>{copiedText ? 'Copied!' : 'Copy Data'}</span>
              </button>
            )}

            <button
              onClick={() => onDownload(file)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#e63946] hover:bg-[#d62839] text-white font-extrabold text-xs comic-btn"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-[#2b1d19] hover:bg-[#ffe4e6] border-2 border-transparent hover:border-[#2b1d19] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body Preview Area */}
        <div className="flex-1 bg-[#2b1d19] overflow-auto p-4 flex items-center justify-center min-h-[400px]">
          {isPdf && (
            <iframe
              src={`${file.previewUrl}#toolbar=1`}
              className="w-full h-[65vh] rounded-xl border-2 border-[#ffd166] shadow-lg bg-white"
              title={file.originalName}
            />
          )}

          {isImage && (
            <div className="max-h-[65vh] flex items-center justify-center">
              <img
                src={file.previewUrl}
                alt={file.originalName}
                className="max-h-[65vh] max-w-full object-contain rounded-xl border-2 border-[#ffd166] shadow-xl"
              />
            </div>
          )}

          {isText && (
            <div className="w-full h-[65vh] bg-[#1e1411] text-[#fff8e7] p-6 rounded-xl font-mono text-xs overflow-auto border-2 border-[#ffd166] leading-relaxed">
              {loadingText ? (
                <div className="flex items-center justify-center h-full text-[#ffd166]">
                  Loading shared text data...
                </div>
              ) : (
                <pre className="whitespace-pre-wrap font-mono">{textContent}</pre>
              )}
            </div>
          )}

          {isOfficeDoc && (
            <div className="bg-[#3d2923] text-[#fff8e7] p-8 rounded-2xl max-w-md text-center border-2 border-[#ffd166] shadow-2xl">
              <AlertCircle className="w-12 h-12 text-[#ffd166] mx-auto mb-4" />
              <h4 className="font-display font-bold text-lg mb-2">Office Document Ready</h4>
              <p className="text-xs text-[#f5dec3] mb-6 leading-relaxed">
                Word and PowerPoint files open in your desktop app. Download the file directly to this PC.
              </p>
              <div className="flex justify-center space-x-3">
                <a
                  href={file.downloadUrl}
                  download={file.originalName}
                  className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#e63946] hover:bg-[#d62839] text-white font-extrabold text-xs comic-btn"
                >
                  <Download className="w-4 h-4" />
                  <span>Download File to PC</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#fff8e7] border-t-2 border-[#2b1d19] flex items-center justify-between text-xs font-bold text-[#5a4239]">
          <span>Preview, copy text data, or download shared files directly to this PC.</span>
          <button
            onClick={onClose}
            className="font-extrabold text-[#2b1d19] hover:text-[#e63946]"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
