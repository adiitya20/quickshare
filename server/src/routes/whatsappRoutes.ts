import { Router } from 'express';
import {
  handleMetaWebhookVerify,
  handleWhatsappWebhook,
  handleTwilioWebhook,
  handleWhatsappBridge,
  handleWhatsappSimulateOrBridge
} from '../controllers/whatsappController';

const router = Router();

// Meta WhatsApp Cloud API verification & webhook
router.get('/webhook', handleMetaWebhookVerify);
router.post('/webhook', handleWhatsappWebhook);

// Twilio WhatsApp Sandbox / Business webhook
router.post('/twilio', handleTwilioWebhook);

// Standalone Baileys / Lab Bot bridge endpoint
router.post('/bridge', handleWhatsappBridge);

// Built-in simulator / direct JSON endpoint
router.post('/simulate', handleWhatsappSimulateOrBridge);

export default router;
