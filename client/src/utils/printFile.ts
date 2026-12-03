import { FileItem } from '../types/index.js';

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'jfif', 'svg']);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createHiddenPrintFrame(): HTMLIFrameElement {
  const existing = document.getElementById('shinchanit-print-frame') as HTMLIFrameElement | null;
  if (existing) {
    existing.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'shinchanit-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '0';
  iframe.style.width = '1024px';
  iframe.style.height = '768px';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  return iframe;
}

export function isImageFile(file: FileItem): boolean {
  const ext = file.originalName.split('.').pop()?.toLowerCase() || '';
  return (file.mimeType || '').toLowerCase().includes('image') || IMAGE_EXTENSIONS.has(ext);
}

/**
 * Directly opens the system print dialog for the file's clean print layout
 * without requiring the user to press Ctrl+P.
 * Returns false if the file type (e.g. .docx/.pptx) cannot be printed natively by browsers.
 */
export async function printFileDirectly(file: FileItem): Promise<boolean> {
  const ext = file.originalName.split('.').pop()?.toLowerCase() || '';
  const mime = (file.mimeType || '').toLowerCase();
  const isPdf = mime.includes('pdf') || ext === 'pdf';
  const isImage = isImageFile(file);
  const isText = mime.includes('text') || ext === 'txt';

  if (!isPdf && !isImage && !isText) {
    return false;
  }

  const absolutePreviewUrl = new URL(file.previewUrl, window.location.origin).toString();
  const iframe = createHiddenPrintFrame();

  if (isImage) {
    const html = `<!DOCTYPE html>
<html>
  <head>
    <title>${escapeHtml(file.originalName)}</title>
    <style>
      @page { margin: 10mm; }
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #fff;
      }
      img {
        max-width: 100%;
        max-height: 100vh;
        object-fit: contain;
      }
    </style>
  </head>
  <body>
    <img id="print-img" src="${escapeHtml(absolutePreviewUrl)}" alt="${escapeHtml(file.originalName)}" />
  </body>
</html>`;

    const doc = iframe.contentWindow?.document;
    if (!doc) return false;
    doc.open();
    doc.write(html);
    doc.close();

    const img = doc.getElementById('print-img') as HTMLImageElement | null;
    if (img) {
      const triggerPrint = () => {
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        }, 150);
      };
      if (img.complete) {
        triggerPrint();
      } else {
        img.onload = triggerPrint;
      }
    }
    return true;
  }

  if (isText) {
    const res = await fetch(absolutePreviewUrl);
    if (!res.ok) throw new Error('Failed to load text file for printing.');
    const text = await res.text();

    const html = `<!DOCTYPE html>
<html>
  <head>
    <title>${escapeHtml(file.originalName)}</title>
    <style>
      @page { margin: 15mm; }
      body {
        margin: 0;
        font-family: "Courier New", Consolas, monospace;
        font-size: 11pt;
        line-height: 1.5;
        color: #111;
        background: #fff;
      }
      pre {
        margin: 0;
        white-space: pre-wrap;
        word-break: break-word;
      }
    </style>
  </head>
  <body>
    <pre>${escapeHtml(text)}</pre>
  </body>
</html>`;

    const doc = iframe.contentWindow?.document;
    if (!doc) return false;
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 100);
    return true;
  }

  // PDF: load directly into hidden iframe and trigger print once loaded
  iframe.onload = () => {
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        const win = window.open(absolutePreviewUrl, '_blank');
        if (win) {
          win.focus();
          setTimeout(() => win.print(), 500);
        }
      }
    }, 350);
  };
  iframe.src = absolutePreviewUrl;
  return true;
}
