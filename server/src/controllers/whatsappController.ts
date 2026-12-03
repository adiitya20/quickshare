import crypto from 'crypto';
import path from 'path';
import { Request, Response } from 'express';
import { processIncomingWhatsAppMessage } from '../services/whatsappService';
import { config } from '../utils/config';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function verifyMetaSignature(req: Request): boolean {
  if (!config.whatsappMetaAppSecret) return true;
  const sigHeader = req.headers['x-hub-signature-256'];
  if (typeof sigHeader !== 'string' || !sigHeader.startsWith('sha256=')) {
    return false;
  }
  const rawBody: Buffer | undefined = (req as any).rawBody;
  if (!rawBody) return false;

  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', config.whatsappMetaAppSecret)
      .update(rawBody)
      .digest('hex');

  const sigBuf = Buffer.from(sigHeader);
  const expBuf = Buffer.from(expected);
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

async function downloadMetaMedia(mediaId: string): Promise<{ buffer: Buffer; mimeType?: string } | null> {
  if (!config.whatsappMetaAccessToken) return null;

  const metaRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`, {
    headers: { Authorization: `Bearer ${config.whatsappMetaAccessToken}` }
  });
  if (!metaRes.ok) {
    throw new Error(`Meta media metadata fetch failed (${metaRes.status})`);
  }

  const metaJson = (await metaRes.json()) as { url?: string; mime_type?: string };
  if (!metaJson.url) return null;

  const fileRes = await fetch(metaJson.url, {
    headers: { Authorization: `Bearer ${config.whatsappMetaAccessToken}` }
  });
  if (!fileRes.ok) {
    throw new Error(`Meta media download failed (${fileRes.status})`);
  }

  const arrayBuf = await fileRes.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuf),
    mimeType: metaJson.mime_type
  };
}

async function sendMetaWhatsAppReply(phoneNumberId: string, toPhone: string, body: string): Promise<void> {
  if (!config.whatsappMetaAccessToken || !phoneNumberId) return;

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.whatsappMetaAccessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toPhone,
        type: 'text',
        text: { body }
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('Meta WhatsApp reply failed:', res.status, errText);
    }
  } catch (err) {
    console.error('Meta WhatsApp reply error:', err);
  }
}

async function downloadTwilioMedia(mediaUrl: string): Promise<Buffer> {
  const headers: Record<string, string> = {};
  if (config.twilioAccountSid && config.twilioAuthToken) {
    const auth = Buffer.from(`${config.twilioAccountSid}:${config.twilioAuthToken}`).toString('base64');
    headers.Authorization = `Basic ${auth}`;
  }
  const res = await fetch(mediaUrl, { headers });
  if (!res.ok) {
    throw new Error(`Twilio media download failed (${res.status})`);
  }
  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

/**
 * GET /api/whatsapp/webhook
 * Meta WhatsApp Cloud API webhook verification challenge
 */
export function handleMetaWebhookVerify(req: Request, res: Response) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === config.whatsappVerifyToken && typeof challenge === 'string') {
    return res.status(200).send(challenge);
  }
  return res.status(403).json({ error: 'WhatsApp webhook verification failed.' });
}

/**
 * POST /api/whatsapp/webhook
 * Supports both Meta WhatsApp Cloud API events and direct JSON payloads (legacy/custom)
 */
export async function handleWhatsappWebhook(req: Request, res: Response) {
  try {
    const body = req.body || {};

    // A. Meta WhatsApp Cloud API payload
    if (body.object === 'whatsapp_business_account' && Array.isArray(body.entry)) {
      if (!verifyMetaSignature(req)) {
        return res.status(401).json({ error: 'Invalid Meta webhook signature' });
      }

      for (const entry of body.entry) {
        const changes = Array.isArray(entry.changes) ? entry.changes : [];
        for (const change of changes) {
          const value = change.value || {};
          const phoneNumberId = value.metadata?.phone_number_id || config.whatsappMetaPhoneNumberId;
          const messages = Array.isArray(value.messages) ? value.messages : [];

          for (const msg of messages) {
            const fromPhone = msg.from;
            if (!fromPhone) continue;

            try {
              if (msg.type === 'text') {
                const result = processIncomingWhatsAppMessage({
                  fromPhone,
                  text: msg.text?.body || ''
                });
                await sendMetaWhatsAppReply(phoneNumberId, fromPhone, result.replyText);
              } else if (msg.type === 'document' && msg.document?.id) {
                const downloaded = await downloadMetaMedia(msg.document.id);
                if (!downloaded) {
                  await sendMetaWhatsAppReply(phoneNumberId, fromPhone, '❌ Could not download document from WhatsApp.');
                  continue;
                }
                const result = processIncomingWhatsAppMessage({
                  fromPhone,
                  text: msg.document.caption || '',
                  media: {
                    buffer: downloaded.buffer,
                    fileName: msg.document.filename,
                    mimeType: msg.document.mime_type || downloaded.mimeType
                  }
                });
                await sendMetaWhatsAppReply(phoneNumberId, fromPhone, result.replyText);
              } else if (msg.type === 'image' && msg.image?.id) {
                const downloaded = await downloadMetaMedia(msg.image.id);
                if (!downloaded) {
                  await sendMetaWhatsAppReply(phoneNumberId, fromPhone, '❌ Could not download image from WhatsApp.');
                  continue;
                }
                const result = processIncomingWhatsAppMessage({
                  fromPhone,
                  text: msg.image.caption || '',
                  media: {
                    buffer: downloaded.buffer,
                    mimeType: msg.image.mime_type || downloaded.mimeType || 'image/jpeg'
                  }
                });
                await sendMetaWhatsAppReply(phoneNumberId, fromPhone, result.replyText);
              } else {
                await sendMetaWhatsAppReply(
                  phoneNumberId,
                  fromPhone,
                  'ℹ️ Unsupported message type. Send PAIR <PIN>, or send a PDF/DOCX/PPTX/Image.'
                );
              }
            } catch (msgErr: any) {
              console.error('Meta message processing error:', msgErr);
              await sendMetaWhatsAppReply(
                phoneNumberId,
                fromPhone,
                `❌ Failed to process your file: ${msgErr.message || 'Unknown error'}`
              );
            }
          }
        }
      }

      return res.status(200).send('EVENT_RECEIVED');
    }

    // B. Direct JSON webhook / simulator fallback
    return handleWhatsappSimulateOrBridge(req, res);
  } catch (error: any) {
    console.error('handleWhatsappWebhook error:', error);
    return res.status(500).json({ error: error.message || 'WhatsApp message processing failed.' });
  }
}

/**
 * POST /api/whatsapp/twilio
 * Twilio WhatsApp Sandbox / Business Webhook (responds with TwiML)
 */
export async function handleTwilioWebhook(req: Request, res: Response) {
  try {
    const body = req.body || {};
    const fromPhone = String(body.From || '');
    const text = String(body.Body || '').trim();
    const numMedia = parseInt(String(body.NumMedia || '0'), 10) || 0;

    let replyMessages: string[] = [];

    if (numMedia > 0) {
      for (let i = 0; i < numMedia; i++) {
        const mediaUrl = body[`MediaUrl${i}`];
        const mimeType = String(body[`MediaContentType${i}`] || 'application/octet-stream');
        if (!mediaUrl) continue;

        try {
          const buffer = await downloadTwilioMedia(String(mediaUrl));
          const urlFilename = path.basename(new URL(String(mediaUrl)).pathname || '');
          const result = processIncomingWhatsAppMessage({
            fromPhone,
            text: i === 0 ? text : '',
            media: {
              buffer,
              fileName: urlFilename && urlFilename.includes('.') ? urlFilename : undefined,
              mimeType
            }
          });
          replyMessages.push(result.replyText);
        } catch (err: any) {
          replyMessages.push(`❌ Failed to download attachment #${i + 1}: ${err.message}`);
        }
      }
    } else {
      const result = processIncomingWhatsAppMessage({
        fromPhone,
        text
      });
      replyMessages.push(result.replyText);
    }

    const combinedReply = replyMessages.join('\n\n') || 'ShinchanIt received your message.';
    res.setHeader('Content-Type', 'text/xml');
    return res.status(200).send(`<Response><Message>${escapeXml(combinedReply)}</Message></Response>`);
  } catch (error: any) {
    console.error('handleTwilioWebhook error:', error);
    res.setHeader('Content-Type', 'text/xml');
    return res
      .status(200)
      .send(`<Response><Message>${escapeXml('❌ Error processing your WhatsApp message.')}</Message></Response>`);
  }
}

/**
 * POST /api/whatsapp/bridge
 * Endpoint for the standalone Baileys/WhatsApp-Web lab bot bridge
 */
export function handleWhatsappBridge(req: Request, res: Response) {
  if (config.whatsappBridgeSecret) {
    const provided = req.headers['x-bridge-secret'];
    if (provided !== config.whatsappBridgeSecret) {
      return res.status(401).json({ error: 'Unauthorized WhatsApp bridge request' });
    }
  }

  return handleWhatsappSimulateOrBridge(req, res);
}

/**
 * POST /api/whatsapp/simulate
 * Interactive simulator & bridge handler supporting full PAIR -> FILE -> UNPAIR lifecycle
 */
export function handleWhatsappSimulateOrBridge(req: Request, res: Response) {
  try {
    const {
      fromPhone,
      pin,
      message,
      fileName,
      mimeType,
      fileBase64,
      textContent
    } = req.body || {};

    const hasBase64 = typeof fileBase64 === 'string' && fileBase64.length > 0;
    const hasTextNote = typeof textContent === 'string' && textContent.trim().length > 0;

    let media: { buffer: Buffer; fileName?: string; mimeType?: string } | undefined;
    if (hasBase64) {
      media = {
        buffer: Buffer.from(fileBase64, 'base64'),
        fileName: fileName || undefined,
        mimeType: mimeType || 'application/octet-stream'
      };
    } else if (hasTextNote) {
      media = {
        buffer: Buffer.from(textContent.trim(), 'utf8'),
        fileName: fileName || 'WhatsApp_Note.txt',
        mimeType: mimeType || 'text/plain'
      };
    }

    const result = processIncomingWhatsAppMessage({
      fromPhone: fromPhone ? String(fromPhone) : undefined,
      pin: pin ? String(pin) : undefined,
      text: typeof message === 'string' ? message : hasTextNote ? textContent : undefined,
      media,
      saveTextAsNote: hasTextNote
    });

    if (!result.ok) {
      return res.status(result.statusCode).json({
        success: false,
        error: result.replyText,
        replyText: result.replyText,
        action: result.action
      });
    }

    return res.status(result.statusCode).json({
      success: true,
      action: result.action,
      message: result.replyText,
      replyText: result.replyText,
      pcId: result.pcId,
      sessionId: result.sessionId,
      pairedPhoneMasked: result.pairedPhoneMasked ?? null,
      file: result.file ?? null,
      totalFiles: result.totalFiles
    });
  } catch (error: any) {
    console.error('handleWhatsappSimulateOrBridge error:', error);
    return res.status(500).json({ error: error.message || 'WhatsApp message processing failed.' });
  }
}
