export type SessionStatus = 'WAITING' | 'CONNECTED' | 'UPLOADING' | 'READY' | 'EXPIRED' | 'CLOSED';

export interface SessionRecord {
  id: string;
  pc_id: string;
  pin: string;
  token_hash: string;
  created_at: string;
  expires_at: string;
  status: SessionStatus;
  paired_phone?: string | null;
  paired_at?: string | null;
}

export type FileSender = 'mobile' | 'pc' | 'whatsapp';

export interface FileRecord {
  id: string;
  session_id: string;
  original_filename: string;
  stored_filename: string;
  mime_type: string;
  size: number;
  sender?: FileSender;
  created_at: string;
}

export interface CreateSessionRequest {
  pcId?: string;
}

export interface CreateSessionResponse {
  sessionId: string;
  pcId: string;
  pin: string;
  token: string;
  qrUrl: string;
  whatsappUrl: string;
  whatsappBotNumber: string;
  expiresAt: string;
  durationSeconds: number;
}

export interface SessionInfoResponse {
  sessionId: string;
  pcId: string;
  pin: string;
  whatsappUrl?: string;
  whatsappBotNumber?: string;
  pairedPhoneMasked?: string | null;
  whatsappLinked?: boolean;
  expiresAt: string;
  status: SessionStatus;
  isExpired: boolean;
  files: FileItem[];
}

export interface FileItem {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  sender: FileSender;
  createdAt: string;
  downloadUrl: string;
  previewUrl: string;
}

export interface SocketEvents {
  join_pc_session: (data: { token: string }) => void;
  phone_connected: (data: { pcId: string; timestamp: string; pairedPhoneMasked?: string | null; via?: 'web' | 'whatsapp' }) => void;
  phone_disconnected: (data: { pcId: string; timestamp: string; reason?: string }) => void;
  files_received: (data: { files: FileItem[]; totalFiles: number }) => void;
  session_expired: (data: { reason: string }) => void;
  session_closed: (data: { reason: string }) => void;
  file_deleted: (data: { fileId: string }) => void;
}
