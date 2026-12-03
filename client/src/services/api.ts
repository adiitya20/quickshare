import { SessionData, FileItem, FileSender, SimulateWhatsappPayload, SimulateWhatsappResponse } from '../types/index.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function createSession(pcId?: string): Promise<SessionData> {
  const response = await fetch(`${API_BASE}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pcId })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to create PC session');
  }

  return response.json();
}

export async function getSessionInfo(token: string): Promise<SessionData> {
  const encodedToken = encodeURIComponent(token);
  const response = await fetch(`${API_BASE}/sessions/${encodedToken}`);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Session expired or not found');
  }

  return response.json();
}

export async function notifyPhoneConnected(token: string): Promise<{ success: boolean; pcId: string }> {
  const encodedToken = encodeURIComponent(token);
  const response = await fetch(`${API_BASE}/sessions/${encodedToken}/notify-connected`, {
    method: 'POST'
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to notify connection');
  }

  return response.json();
}

export async function regenerateSession(token: string): Promise<SessionData> {
  const encodedToken = encodeURIComponent(token);
  const response = await fetch(`${API_BASE}/sessions/${encodedToken}/regenerate`, {
    method: 'POST'
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to regenerate session');
  }

  return response.json();
}

export async function deleteSession(token: string): Promise<void> {
  const encodedToken = encodeURIComponent(token);
  await fetch(`${API_BASE}/sessions/${encodedToken}`, { method: 'DELETE' });
}

export async function uploadFiles(
  token: string,
  files: File[],
  onProgress?: (progressPercent: number) => void,
  sender: FileSender = 'mobile'
): Promise<{ success: boolean; files: FileItem[]; sessionFiles: FileItem[]; totalFiles: number }> {
  const CHUNK_SIZE = 1.5 * 1024 * 1024;
  const encodedToken = encodeURIComponent(token);

  let totalBytes = files.reduce((acc, f) => acc + f.size, 0);
  let totalUploadedBytes = 0;
  const resultFiles: FileItem[] = [];
  let latestSessionFiles: FileItem[] = [];
  let lastTotalFilesCount = 0;

  for (const file of files) {
    const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE) || 1;

    // Upload chunks sequentially so serverless containers keep chunk state & files together
    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const chunkBlob = file.slice(start, end);

      const formData = new FormData();
      formData.append('fileId', fileId);
      formData.append('chunkIndex', chunkIndex.toString());
      formData.append('totalChunks', totalChunks.toString());
      formData.append('originalName', file.name);
      formData.append('mimeType', file.type || 'application/octet-stream');
      formData.append('totalSize', file.size.toString());
      formData.append('sender', sender);
      formData.append('chunk', chunkBlob, file.name);

      const response = await fetch(`${API_BASE}/sessions/${encodedToken}/files/chunk`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Upload failed for ${file.name} (Status ${response.status})`);
      }

      const resData = await response.json();
      totalUploadedBytes += (end - start);

      if (onProgress && totalBytes > 0) {
        onProgress(Math.min(99, Math.round((totalUploadedBytes / totalBytes) * 100)));
      }

      if (resData.completed && resData.file) {
        resultFiles.push(resData.file);
        if (Array.isArray(resData.files)) {
          latestSessionFiles = resData.files;
        }
        if (resData.totalFiles) lastTotalFilesCount = resData.totalFiles;
      }
    }
  }

  if (onProgress) onProgress(100);

  return {
    success: true,
    files: resultFiles,
    sessionFiles: latestSessionFiles.length > 0 ? latestSessionFiles : resultFiles,
    totalFiles: lastTotalFilesCount || resultFiles.length
  };
}

export async function shareTextData(
  token: string,
  text: string,
  sender: FileSender = 'mobile',
  title?: string
): Promise<{ success: boolean; file: FileItem; files: FileItem[]; totalFiles: number }> {
  const encodedToken = encodeURIComponent(token);
  const response = await fetch(`${API_BASE}/sessions/${encodedToken}/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, sender, title })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to share text data');
  }

  return response.json();
}

export async function unpairWhatsappSession(
  token: string
): Promise<{ success: boolean; status: string; whatsappLinked: boolean; pairedPhoneMasked: string | null }> {
  const encodedToken = encodeURIComponent(token);
  const response = await fetch(`${API_BASE}/sessions/${encodedToken}/unpair`, {
    method: 'POST'
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to disconnect WhatsApp phone');
  }

  return response.json();
}

export async function simulateWhatsappForward(
  payload: SimulateWhatsappPayload | string,
  fileName?: string,
  textContent?: string,
  fileBase64?: string
): Promise<SimulateWhatsappResponse> {
  const body: SimulateWhatsappPayload =
    typeof payload === 'string'
      ? { pin: payload, fileName, textContent, fileBase64 }
      : payload;

  const response = await fetch(`${API_BASE}/whatsapp/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.replyText || 'WhatsApp forward failed');
  }

  return data;
}

export async function deleteSingleFile(fileId: string): Promise<void> {
  const encodedId = encodeURIComponent(fileId);
  const response = await fetch(`${API_BASE}/files/${encodedId}`, { method: 'DELETE' });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to delete file');
  }
}

export async function deleteAllFiles(token: string): Promise<void> {
  const encodedToken = encodeURIComponent(token);
  const response = await fetch(`${API_BASE}/sessions/${encodedToken}/files`, { method: 'DELETE' });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to delete all files');
  }
}
