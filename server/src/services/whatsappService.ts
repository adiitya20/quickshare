import path from 'path';
import {
  getSessionByPin,
  getSessionByPairedPhone,
  getSessionFiles,
  pairPhoneToSession,
  unpairSessionPhone,
  updateSessionStatus,
  maskPhoneNumber,
  normalizePhoneNumber
} from './sessionService';
import { createFileRecord } from './fileService';
import {
  notifyFilesReceived,
  notifyPhoneConnected,
  notifyPhoneDisconnected
} from './socketService';
import { isAllowedExtension } from '../utils/sanitizer';
import { config } from '../utils/config';
import { FileItem, SessionRecord } from '../types';

export interface IncomingWhatsAppPayload {
  fromPhone?: string;
  pin?: string;
  text?: string;
  media?: {
    buffer: Buffer;
    fileName?: string;
    mimeType?: string;
  };
  saveTextAsNote?: boolean;
}

export interface WhatsAppProcessResult {
  ok: boolean;
  statusCode: number;
  action: 'PAIRED' | 'UNPAIRED' | 'FILE_SAVED' | 'STATUS' | 'HELP' | 'ERROR';
  replyText: string;
  sessionId?: string;
  pcId?: string;
  file?: FileItem | null;
  totalFiles?: number;
  pairedPhoneMasked?: string | null;
}

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'text/plain': '.txt'
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getMinutesRemaining(expiresAt: string): number {
  return Math.max(1, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 60000));
}

function resolveMediaFilename(fileName?: string, mimeType?: string): string {
  const cleanMime = (mimeType || '').split(';')[0].trim().toLowerCase();
  const extFromMime = MIME_TO_EXT[cleanMime] || '';

  if (fileName && fileName.trim()) {
    const trimmed = fileName.trim();
    if (path.extname(trimmed)) {
      return trimmed;
    }
    return extFromMime ? `${trimmed}${extFromMime}` : trimmed;
  }

  const prefix = cleanMime.startsWith('image/') ? 'WhatsApp_Photo' : 'WhatsApp_File';
  return `${prefix}_${Date.now()}${extFromMime || '.pdf'}`;
}

function extractPairPin(text: string): string | null {
  const trimmed = text.trim();
  const cmdMatch = trimmed.match(/^(?:PAIR|CONNECT|LINK|JOIN)\s+(\d{4,6})$/i);
  if (cmdMatch) return cmdMatch[1];

  const rawPinMatch = trimmed.match(/^(\d{6})$/);
  if (rawPinMatch) return rawPinMatch[1];

  return null;
}

function isUnpairCommand(text: string): boolean {
  return /^(?:UNPAIR|DISCONNECT|STOP|EXIT|LOGOUT|BYE)$/i.test(text.trim());
}

function isStatusOrHelpCommand(text: string): boolean {
  return /^(?:STATUS|HELP|HI|HELLO|START|\?)$/i.test(text.trim());
}

function formatFileItems(sessionId: string): FileItem[] {
  return getSessionFiles(sessionId).map((f) => ({
    id: f.id,
    originalName: f.original_filename,
    mimeType: f.mime_type,
    size: f.size,
    sender: f.sender || 'mobile',
    createdAt: f.created_at,
    downloadUrl: `/api/files/${f.id}`,
    previewUrl: `/api/files/${f.id}?preview=true`
  }));
}

function pairSessionForPhone(session: SessionRecord, fromPhone?: string): WhatsAppProcessResult {
  const normalizedPhone = fromPhone ? normalizePhoneNumber(fromPhone) : '';

  if (normalizedPhone && session.paired_phone && session.paired_phone !== normalizedPhone) {
    return {
      ok: false,
      statusCode: 409,
      action: 'ERROR',
      replyText: `⚠️ ${session.pc_id} is already linked to another phone. Click "Generate New QR" on that PC first.`
    };
  }

  let masked: string | null = null;
  if (normalizedPhone) {
    const { previousSessions } = pairPhoneToSession(session, normalizedPhone);
    for (const prev of previousSessions) {
      notifyPhoneDisconnected(prev.id, prev.pc_id, 'Phone switched to another PC');
    }
    masked = maskPhoneNumber(normalizedPhone);
    notifyPhoneConnected(session.id, session.pc_id, masked, 'whatsapp');
  } else {
    if (session.status === 'WAITING') {
      updateSessionStatus(session.id, 'CONNECTED');
    }
    notifyPhoneConnected(session.id, session.pc_id, null, 'whatsapp');
  }

  const minsLeft = getMinutesRemaining(session.expires_at);
  return {
    ok: true,
    statusCode: 200,
    action: 'PAIRED',
    sessionId: session.id,
    pcId: session.pc_id,
    pairedPhoneMasked: masked,
    replyText: `✅ Linked to ${session.pc_id} for ${minsLeft} min!\n\nForward or send your PDFs, documents, or photos in this chat — they will appear on ${session.pc_id} immediately.\n\nSend UNPAIR when you finish.`
  };
}

export function processIncomingWhatsAppMessage(payload: IncomingWhatsAppPayload): WhatsAppProcessResult {
  const fromPhone = payload.fromPhone ? normalizePhoneNumber(payload.fromPhone) : '';
  const text = (payload.text || '').trim();
  const hasMedia = Boolean(payload.media && payload.media.buffer);

  // 1. Handle text-only commands (PAIR, UNPAIR, STATUS/HELP)
  if (!hasMedia && text && !payload.saveTextAsNote) {
    const pairPin = extractPairPin(text);
    if (pairPin) {
      const session = getSessionByPin(pairPin);
      if (!session) {
        return {
          ok: false,
          statusCode: 404,
          action: 'ERROR',
          replyText: `❌ Invalid or expired PIN (${pairPin}). Please check the PIN on your PC screen.`
        };
      }
      return pairSessionForPhone(session, fromPhone);
    }

    if (isUnpairCommand(text)) {
      if (!fromPhone) {
        return {
          ok: false,
          statusCode: 400,
          action: 'ERROR',
          replyText: '❌ Phone number is required to unpair.'
        };
      }

      const active = getSessionByPairedPhone(fromPhone);
      if (!active) {
        return {
          ok: true,
          statusCode: 200,
          action: 'UNPAIRED',
          replyText: 'ℹ️ Your WhatsApp is not currently linked to any PC.'
        };
      }

      unpairSessionPhone(active);
      notifyPhoneDisconnected(active.id, active.pc_id, 'Student sent UNPAIR via WhatsApp');
      return {
        ok: true,
        statusCode: 200,
        action: 'UNPAIRED',
        sessionId: active.id,
        pcId: active.pc_id,
        pairedPhoneMasked: null,
        replyText: `🔒 Disconnected from ${active.pc_id}. Your WhatsApp is no longer linked to any PC.`
      };
    }

    if (isStatusOrHelpCommand(text)) {
      const active = fromPhone ? getSessionByPairedPhone(fromPhone) : null;
      if (active) {
        const minsLeft = getMinutesRemaining(active.expires_at);
        return {
          ok: true,
          statusCode: 200,
          action: 'STATUS',
          sessionId: active.id,
          pcId: active.pc_id,
          pairedPhoneMasked: maskPhoneNumber(fromPhone),
          replyText: `🔗 Linked to ${active.pc_id} (${minsLeft} min remaining).\nSend any PDF, DOCX, PPTX, or photo to print, or send UNPAIR to disconnect.`
        };
      }
      return {
        ok: true,
        statusCode: 200,
        action: 'HELP',
        replyText: `🖍️ Welcome to ShinchanIt!\n\nTo connect to a PC:\n1. Scan the WhatsApp QR on the PC screen\n2. Or send: PAIR <6-digit PIN>\n\nOnce linked, forward any document here.`
      };
    }
  }

  // 2. Resolve session for file/note delivery
  let session: SessionRecord | null = null;
  if (fromPhone) {
    session = getSessionByPairedPhone(fromPhone);
  }

  // Allow pairing on-the-fly if an explicit PIN or caption "PAIR <PIN>" was included
  const inlinePin = payload.pin?.trim() || extractPairPin(text);
  if (!session && inlinePin) {
    const byPin = getSessionByPin(inlinePin);
    if (byPin) {
      if (fromPhone) {
        const pairRes = pairSessionForPhone(byPin, fromPhone);
        if (!pairRes.ok) return pairRes;
      }
      session = byPin;
    }
  }

  if (!session) {
    if (inlinePin) {
      return {
        ok: false,
        statusCode: 404,
        action: 'ERROR',
        replyText: `❌ No active PC session found for PIN ${inlinePin}. Check the PC screen.`
      };
    }
    return {
      ok: false,
      statusCode: 404,
      action: 'ERROR',
      replyText: `⚠️ Your phone is not linked to any PC.\n\nScan the WhatsApp QR code on your PC screen, or send:\nPAIR <PIN>`
    };
  }

  // 3. Prepare file buffer & validate security constraints
  let buffer: Buffer;
  let originalName: string;
  let resolvedMime: string;

  if (hasMedia && payload.media) {
    buffer = payload.media.buffer;
    resolvedMime = payload.media.mimeType || 'application/octet-stream';
    originalName = resolveMediaFilename(payload.media.fileName, resolvedMime);
  } else if (text) {
    buffer = Buffer.from(text, 'utf8');
    originalName = payload.media?.fileName || 'WhatsApp_Note.txt';
    resolvedMime = 'text/plain';
  } else {
    return {
      ok: false,
      statusCode: 400,
      action: 'ERROR',
      replyText: '⚠️ Please attach a document/photo or send a command like PAIR <PIN>.'
    };
  }

  if (!isAllowedExtension(originalName)) {
    return {
      ok: false,
      statusCode: 400,
      action: 'ERROR',
      replyText: `❌ File type not allowed (${path.extname(originalName) || originalName}). Allowed: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, WEBP, TXT.`
    };
  }

  const maxFileBytes = config.maxFileSizeMB * 1024 * 1024;
  if (buffer.length > maxFileBytes) {
    return {
      ok: false,
      statusCode: 400,
      action: 'ERROR',
      replyText: `❌ File too large (${formatFileSize(buffer.length)}). Maximum allowed is ${config.maxFileSizeMB} MB.`
    };
  }

  const existingFiles = getSessionFiles(session.id);
  if (existingFiles.length >= config.maxSessionFiles) {
    return {
      ok: false,
      statusCode: 400,
      action: 'ERROR',
      replyText: `❌ Session limit reached (${config.maxSessionFiles} files max on ${session.pc_id}).`
    };
  }

  const currentTotalBytes = existingFiles.reduce((sum, f) => sum + f.size, 0);
  const maxSessionBytes = config.maxSessionTotalSizeMB * 1024 * 1024;
  if (currentTotalBytes + buffer.length > maxSessionBytes) {
    return {
      ok: false,
      statusCode: 400,
      action: 'ERROR',
      replyText: `❌ Session storage limit (${config.maxSessionTotalSizeMB} MB) reached on ${session.pc_id}.`
    };
  }

  // 4. Persist file and broadcast to PC over Socket.io
  const fileRecord = createFileRecord(
    session.id,
    originalName,
    `wa-${Date.now()}-${originalName}`,
    resolvedMime,
    buffer.length,
    buffer,
    'whatsapp'
  );

  updateSessionStatus(session.id, 'READY');
  if (fromPhone && !session.paired_phone) {
    pairPhoneToSession(session, fromPhone);
  }

  const formattedFiles = formatFileItems(session.id);
  notifyFilesReceived(session.id, formattedFiles, formattedFiles.length);

  const createdFileItem: FileItem = {
    id: fileRecord.id,
    originalName: fileRecord.original_filename,
    mimeType: fileRecord.mime_type,
    size: fileRecord.size,
    sender: fileRecord.sender || 'whatsapp',
    createdAt: fileRecord.created_at,
    downloadUrl: `/api/files/${fileRecord.id}`,
    previewUrl: `/api/files/${fileRecord.id}?preview=true`
  };

  return {
    ok: true,
    statusCode: 201,
    action: 'FILE_SAVED',
    sessionId: session.id,
    pcId: session.pc_id,
    file: createdFileItem,
    totalFiles: formattedFiles.length,
    pairedPhoneMasked: maskPhoneNumber(fromPhone || session.paired_phone),
    replyText: `📄 "${fileRecord.original_filename}" (${formatFileSize(buffer.length)}) sent to ${session.pc_id}! (${formattedFiles.length} file${formattedFiles.length === 1 ? '' : 's'} ready)`
  };
}
