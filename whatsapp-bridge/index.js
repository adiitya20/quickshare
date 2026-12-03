import 'dotenv/config';
import makeWASocket, {
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  useMultiFileAuthState
} from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';

const API_URL = (process.env.SHINCHANIT_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const BRIDGE_SECRET = process.env.WHATSAPP_BRIDGE_SECRET || '';

const logger = pino({ level: 'silent' });

function unwrapMessage(msg) {
  if (!msg) return null;
  if (msg.ephemeralMessage?.message) return unwrapMessage(msg.ephemeralMessage.message);
  if (msg.viewOnceMessage?.message) return unwrapMessage(msg.viewOnceMessage.message);
  if (msg.viewOnceMessageV2?.message) return unwrapMessage(msg.viewOnceMessageV2.message);
  if (msg.documentWithCaptionMessage?.message) return unwrapMessage(msg.documentWithCaptionMessage.message);
  return msg;
}

async function forwardToShinchanIt(payload) {
  const headers = { 'Content-Type': 'application/json' };
  if (BRIDGE_SECRET) {
    headers['x-bridge-secret'] = BRIDGE_SECRET;
  }

  const res = await fetch(`${API_URL}/api/whatsapp/bridge`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

async function startBridge() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth_info');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger,
    auth: state,
    printQRInTerminal: false
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n🖍️  Scan this QR code once with your WhatsApp Bot phone:\n');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log(`WhatsApp connection closed (status ${statusCode}). Reconnecting: ${shouldReconnect}`);
      if (shouldReconnect) {
        setTimeout(() => startBridge(), 3000);
      }
    } else if (connection === 'open') {
      const botJid = sock.user?.id?.split(':')[0] || 'Unknown';
      console.log(`✅ ShinchanIt WhatsApp Bridge connected! Bot number: +${botJid}`);
      console.log(`🔗 Forwarding messages to: ${API_URL}/api/whatsapp/bridge`);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const rawMsg of messages) {
      try {
        if (!rawMsg.message || rawMsg.key.fromMe) continue;
        const jid = rawMsg.key.remoteJid || '';
        // Ignore group chats and status broadcasts
        if (!jid || jid.endsWith('@g.us') || jid === 'status@broadcast') continue;

        const content = unwrapMessage(rawMsg.message);
        if (!content) continue;

        const text =
          content.conversation ||
          content.extendedTextMessage?.text ||
          content.documentMessage?.caption ||
          content.imageMessage?.caption ||
          '';

        let fileName;
        let mimeType;
        let fileBase64;

        if (content.documentMessage) {
          const buffer = await downloadMediaMessage(rawMsg, 'buffer', {}, { logger });
          fileName = content.documentMessage.fileName || undefined;
          mimeType = content.documentMessage.mimetype || 'application/octet-stream';
          fileBase64 = Buffer.from(buffer).toString('base64');
        } else if (content.imageMessage) {
          const buffer = await downloadMediaMessage(rawMsg, 'buffer', {}, { logger });
          mimeType = content.imageMessage.mimetype || 'image/jpeg';
          fileBase64 = Buffer.from(buffer).toString('base64');
        }

        if (!text && !fileBase64) continue;

        const { data } = await forwardToShinchanIt({
          fromPhone: jid,
          text,
          fileName,
          mimeType,
          fileBase64
        });

        const reply = data?.replyText || data?.message || data?.error;
        if (reply) {
          await sock.sendMessage(jid, { text: reply }, { quoted: rawMsg });
        }
      } catch (err) {
        console.error('Error handling incoming WhatsApp message:', err);
      }
    }
  });
}

startBridge().catch((err) => {
  console.error('Failed to start ShinchanIt WhatsApp Bridge:', err);
  process.exit(1);
});
