import { 
  dbInsertSession, 
  dbGetSessionByTokenHash, 
  dbGetSessionById, 
  dbGetSessionByPin,
  dbGetActiveSessionByPairedPhone,
  dbSetSessionPairedPhone,
  dbUnpairPhoneFromOtherSessions,
  dbUpdateSessionStatus, 
  dbGetFilesBySessionId, 
  dbGetExpiredSessions, 
  dbMarkSessionExpired, 
  dbDeleteSession 
} from '../db';
import { generateSignedToken, decodeSignedToken, generateNumericPin, hashToken, generateId } from '../utils/crypto';
import { config } from '../utils/config';
import { SessionRecord, FileRecord, SessionStatus } from '../types';

export function createSession(pcIdInput?: string): {
  session: SessionRecord;
  rawToken: string;
} {
  const sessionId = generateId();
  const pcId = pcIdInput || `PC-${Math.floor(1000 + Math.random() * 9000)}`;
  let pin = generateNumericPin();
  for (let attempt = 0; attempt < 10; attempt++) {
    if (!dbGetSessionByPin(pin)) break;
    pin = generateNumericPin();
  }
  const rawToken = generateSignedToken(sessionId, pcId, pin, config.sessionDurationMinutes);
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.sessionDurationMinutes * 60 * 1000);

  const session: SessionRecord = {
    id: sessionId,
    pc_id: pcId,
    pin,
    token_hash: tokenHash,
    created_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    status: 'WAITING',
    paired_phone: null,
    paired_at: null
  };

  dbInsertSession(session);

  return { session, rawToken };
}

export function getSessionByToken(token: string): SessionRecord | null {
  if (!token) return null;

  const tokenHash = hashToken(token);
  const existing = dbGetSessionByTokenHash(tokenHash);
  if (existing) {
    if (new Date(existing.expires_at).getTime() <= Date.now() && existing.status !== 'EXPIRED' && existing.status !== 'CLOSED') {
      existing.status = 'EXPIRED';
      dbUpdateSessionStatus(existing.id, 'EXPIRED');
    }
    return existing;
  }

  const decoded = decodeSignedToken(token);
  if (decoded) {
    const { payload, isExpired } = decoded;
    const session: SessionRecord = {
      id: payload.s,
      pc_id: payload.p,
      pin: payload.pin || '1234',
      token_hash: tokenHash,
      created_at: new Date(payload.e - config.sessionDurationMinutes * 60 * 1000).toISOString(),
      expires_at: new Date(payload.e).toISOString(),
      status: isExpired ? 'EXPIRED' : 'WAITING'
    };
    dbInsertSession(session);
    return session;
  }

  return null;
}

export function getSessionByPin(pin: string): SessionRecord | null {
  if (!pin) return null;
  const session = dbGetSessionByPin(pin);
  if (session) {
    if (new Date(session.expires_at).getTime() <= Date.now() && session.status !== 'EXPIRED' && session.status !== 'CLOSED') {
      session.status = 'EXPIRED';
      session.paired_phone = null;
      session.paired_at = null;
      dbUpdateSessionStatus(session.id, 'EXPIRED');
      return null;
    }
    return session;
  }
  return null;
}

export function normalizePhoneNumber(rawPhone: string): string {
  if (!rawPhone) return '';
  let cleaned = rawPhone.trim();
  // Remove WhatsApp prefixes/JIDs like "whatsapp:+91..." or "919876543210@s.whatsapp.net"
  cleaned = cleaned.replace(/^whatsapp:/i, '');
  const atIndex = cleaned.indexOf('@');
  if (atIndex !== -1) {
    cleaned = cleaned.slice(0, atIndex);
  }
  // Keep only digits
  return cleaned.replace(/\D/g, '');
}

export function maskPhoneNumber(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `••••${digits.slice(-4)}`;
}

export function getSessionByPairedPhone(rawPhone: string): SessionRecord | null {
  const normalized = normalizePhoneNumber(rawPhone);
  if (!normalized) return null;
  const session = dbGetActiveSessionByPairedPhone(normalized);
  if (!session) return null;

  if (new Date(session.expires_at).getTime() <= Date.now() && session.status !== 'EXPIRED' && session.status !== 'CLOSED') {
    session.status = 'EXPIRED';
    session.paired_phone = null;
    session.paired_at = null;
    dbUpdateSessionStatus(session.id, 'EXPIRED');
    return null;
  }

  return session;
}

export function pairPhoneToSession(session: SessionRecord, rawPhone: string): {
  normalizedPhone: string;
  previousSessions: SessionRecord[];
} {
  const normalizedPhone = normalizePhoneNumber(rawPhone);
  const previousSessions = dbUnpairPhoneFromOtherSessions(normalizedPhone, session.id);

  for (const prev of previousSessions) {
    const prevFiles = dbGetFilesBySessionId(prev.id);
    if (prev.status === 'CONNECTED' && prevFiles.length === 0) {
      dbUpdateSessionStatus(prev.id, 'WAITING');
    }
  }

  const nowIso = new Date().toISOString();
  dbSetSessionPairedPhone(session.id, normalizedPhone, nowIso);
  session.paired_phone = normalizedPhone;
  session.paired_at = nowIso;

  if (session.status === 'WAITING') {
    dbUpdateSessionStatus(session.id, 'CONNECTED');
    session.status = 'CONNECTED';
  }

  return { normalizedPhone, previousSessions };
}

export function unpairSessionPhone(session: SessionRecord): void {
  dbSetSessionPairedPhone(session.id, null, null);
  session.paired_phone = null;
  session.paired_at = null;

  const files = dbGetFilesBySessionId(session.id);
  if (session.status === 'CONNECTED' && files.length === 0) {
    dbUpdateSessionStatus(session.id, 'WAITING');
    session.status = 'WAITING';
  }
}

export function getSessionById(sessionId: string): SessionRecord | null {
  return dbGetSessionById(sessionId);
}

export function updateSessionStatus(sessionId: string, status: SessionStatus): void {
  dbUpdateSessionStatus(sessionId, status);
}

export function getSessionFiles(sessionId: string): FileRecord[] {
  return dbGetFilesBySessionId(sessionId);
}

export function getExpiredSessions(): SessionRecord[] {
  return dbGetExpiredSessions(new Date().toISOString());
}

export function markSessionExpired(sessionId: string): void {
  dbMarkSessionExpired(sessionId);
}

export function deleteSessionRecord(sessionId: string): void {
  dbDeleteSession(sessionId);
}
