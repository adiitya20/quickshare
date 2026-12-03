export type SessionStatus = 'WAITING' | 'CONNECTED' | 'UPLOADING' | 'READY' | 'EXPIRED' | 'CLOSED';

export type FileSender = 'mobile' | 'pc' | 'whatsapp';

export interface FileItem {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  sender?: FileSender;
  createdAt: string;
  downloadUrl: string;
  previewUrl: string;
}

export interface SessionData {
  sessionId: string;
  pcId: string;
  pin: string;
  token: string;
  qrUrl: string;
  whatsappUrl?: string;
  whatsappBotNumber?: string;
  pairedPhoneMasked?: string | null;
  whatsappLinked?: boolean;
  expiresAt: string;
  durationSeconds: number;
  status: SessionStatus;
  isExpired?: boolean;
  files?: FileItem[];
}

export interface SimulateWhatsappPayload {
  fromPhone?: string;
  pin?: string;
  message?: string;
  fileName?: string;
  mimeType?: string;
  textContent?: string;
  fileBase64?: string;
}

export interface SimulateWhatsappResponse {
  success: boolean;
  action?: string;
  message: string;
  replyText?: string;
  pcId?: string;
  sessionId?: string;
  pairedPhoneMasked?: string | null;
  file?: FileItem | null;
  totalFiles?: number;
}
