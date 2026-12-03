import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import supertest from 'supertest';
import { app } from '../app.js';
import { initDatabase, dbSetSessionExpiresAt } from '../db/index.js';
import { purgeExpiredSessionsNow, stopCleanupTask } from '../services/cleanupService.js';
import { createSession } from '../services/sessionService.js';

const request = supertest(app);

describe('ShinchanIt API & Security Integration Tests', () => {
  beforeAll(() => {
    initDatabase();
  });

  afterAll(() => {
    stopCleanupTask();
  });

  it('1. GET /api/health should return ok', async () => {
    const res = await request.get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('ShinchanIt API');
  });

  it('2. POST /api/sessions should create session with signed crypto capability token & QR URL', async () => {
    const res = await request.post('/api/sessions').send({ pcId: 'LAB-01 / PC-05' });
    expect(res.status).toBe(201);
    expect(res.body.sessionId).toBeDefined();
    expect(res.body.pcId).toBe('LAB-01 / PC-05');
    expect(res.body.token).toBeDefined();
    expect(res.body.token).toContain('.'); // Signed capability token (payload.signature)
    expect(res.body.qrUrl).toContain(`/upload/${encodeURIComponent(res.body.token)}`);
  });

  it('3. GET /api/sessions/:token should return valid session info', async () => {
    const createRes = await request.post('/api/sessions').send({ pcId: 'LAB-02 / PC-12' });
    const token = createRes.body.token;

    const infoRes = await request.get(`/api/sessions/${encodeURIComponent(token)}`);
    expect(infoRes.status).toBe(200);
    expect(infoRes.body.pcId).toBe('LAB-02 / PC-12');
    expect(infoRes.body.status).toBe('WAITING');
    expect(infoRes.body.isExpired).toBe(false);
    expect(Array.isArray(infoRes.body.files)).toBe(true);
  });

  it('4. POST /api/sessions/:token/files should allow PDF/PNG and reject .exe files', async () => {
    const createRes = await request.post('/api/sessions').send({ pcId: 'LAB-03 / PC-01' });
    const token = createRes.body.token;

    // Test valid file upload (mock text/pdf buffer)
    const validUpload = await request
      .post(`/api/sessions/${encodeURIComponent(token)}/files`)
      .attach('files', Buffer.from('%PDF-1.4 Mock PDF Content'), 'Assignment.pdf');

    expect(validUpload.status).toBe(201);
    expect(validUpload.body.success).toBe(true);
    expect(validUpload.body.files.length).toBe(1);
    expect(validUpload.body.files[0].originalName).toBe('Assignment.pdf');

    // Test invalid executable file upload (.exe)
    const invalidUpload = await request
      .post(`/api/sessions/${encodeURIComponent(token)}/files`)
      .attach('files', Buffer.from('MZ... executable payload'), 'malicious_virus.exe');

    expect(invalidUpload.status).toBe(500);
    expect(invalidUpload.body.error).toContain('not allowed');
  });

  it('5. DELETE /api/files/:fileId should delete single file', async () => {
    const createRes = await request.post('/api/sessions').send({ pcId: 'LAB-01 / PC-09' });
    const token = createRes.body.token;

    const uploadRes = await request
      .post(`/api/sessions/${encodeURIComponent(token)}/files`)
      .attach('files', Buffer.from('Sample Notes text content'), 'Notes.txt');

    const fileId = uploadRes.body.files[0].id;

    const deleteRes = await request.delete(`/api/files/${fileId}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.success).toBe(true);

    // Verify file is gone
    const fileCheck = await request.get(`/api/files/${fileId}`);
    expect(fileCheck.status).toBe(404);
  });

  it('6. Automatic purge of expired sessions', async () => {
    const { session, rawToken } = createSession('EXPIRED-PC');
    dbSetSessionExpiresAt(session.id, new Date(Date.now() - 10000).toISOString());

    const count = purgeExpiredSessionsNow();
    expect(count).toBeGreaterThanOrEqual(1);

    const checkRes = await request.get(`/api/sessions/${encodeURIComponent(rawToken)}`);
    expect(checkRes.body.status).toBe('EXPIRED');
    expect(checkRes.body.isExpired).toBe(true);
  });

  it('7. Multi-PC & Multi-User WhatsApp pairing, file routing, isolation, and unpairing', async () => {
    const pcARes = await request.post('/api/sessions').send({ pcId: 'LAB-PC-A' });
    const pcBRes = await request.post('/api/sessions').send({ pcId: 'LAB-PC-B' });
    const pcCRes = await request.post('/api/sessions').send({ pcId: 'LAB-PC-C' });

    const pinA = pcARes.body.pin;
    const tokenA = pcARes.body.token;
    const pinB = pcBRes.body.pin;
    const tokenB = pcBRes.body.token;
    const pinC = pcCRes.body.pin;
    const tokenC = pcCRes.body.token;

    const studentAPhone = '+919876543210';
    const studentBPhone = '+919999900001';

    // Student A pairs with PC-A
    const pairARes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentAPhone,
      message: `PAIR ${pinA}`
    });
    expect(pairARes.status).toBe(200);
    expect(pairARes.body.action).toBe('PAIRED');
    expect(pairARes.body.pcId).toBe('LAB-PC-A');
    expect(pairARes.body.pairedPhoneMasked).toBe('••••3210');

    // Verify PC-A shows linked status
    const infoA = await request.get(`/api/sessions/${encodeURIComponent(tokenA)}`);
    expect(infoA.body.whatsappLinked).toBe(true);
    expect(infoA.body.pairedPhoneMasked).toBe('••••3210');

    // Student B cannot hijack PC-A while Student A is paired
    const hijackRes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentBPhone,
      message: `PAIR ${pinA}`
    });
    expect(hijackRes.status).toBe(409);

    // Student B pairs with PC-B
    const pairBRes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentBPhone,
      message: `PAIR ${pinB}`
    });
    expect(pairBRes.status).toBe(200);
    expect(pairBRes.body.pcId).toBe('LAB-PC-B');

    // Student A forwards a PDF without passing PIN again
    const fileARes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentAPhone,
      fileName: 'Shinchan_Notes.pdf',
      mimeType: 'application/pdf',
      fileBase64: Buffer.from('%PDF-1.4 Student A Notes').toString('base64')
    });
    expect(fileARes.status).toBe(201);
    expect(fileARes.body.pcId).toBe('LAB-PC-A');
    expect(fileARes.body.file.originalName).toBe('Shinchan_Notes.pdf');

    // Student B forwards an image without passing PIN again
    const fileBRes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentBPhone,
      mimeType: 'image/png',
      fileBase64: Buffer.from('fake-png-bytes').toString('base64')
    });
    expect(fileBRes.status).toBe(201);
    expect(fileBRes.body.pcId).toBe('LAB-PC-B');

    // Verify strict session isolation between PC-A and PC-B
    const checkA = await request.get(`/api/sessions/${encodeURIComponent(tokenA)}`);
    const checkB = await request.get(`/api/sessions/${encodeURIComponent(tokenB)}`);
    expect(checkA.body.files.length).toBe(1);
    expect(checkA.body.files[0].originalName).toBe('Shinchan_Notes.pdf');
    expect(checkB.body.files.length).toBe(1);
    expect(checkB.body.files[0].originalName).toMatch(/\.png$/);

    // Blocked executable via WhatsApp must fail
    const badFileRes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentAPhone,
      fileName: 'virus.exe',
      mimeType: 'application/octet-stream',
      fileBase64: Buffer.from('MZ').toString('base64')
    });
    expect(badFileRes.status).toBe(400);

    // Student A switches to PC-C -> PC-A automatically unlinks
    const pairCRes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentAPhone,
      message: `PAIR ${pinC}`
    });
    expect(pairCRes.status).toBe(200);
    expect(pairCRes.body.pcId).toBe('LAB-PC-C');

    const checkAAfterSwitch = await request.get(`/api/sessions/${encodeURIComponent(tokenA)}`);
    const checkCAfterSwitch = await request.get(`/api/sessions/${encodeURIComponent(tokenC)}`);
    expect(checkAAfterSwitch.body.whatsappLinked).toBe(false);
    expect(checkCAfterSwitch.body.whatsappLinked).toBe(true);

    // Student A sends UNPAIR -> unlinks from PC-C
    const unpairRes = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentAPhone,
      message: 'UNPAIR'
    });
    expect(unpairRes.status).toBe(200);
    expect(unpairRes.body.action).toBe('UNPAIRED');

    const sendAfterUnpair = await request.post('/api/whatsapp/simulate').send({
      fromPhone: studentAPhone,
      textContent: 'Should fail because unpaired'
    });
    expect(sendAfterUnpair.status).toBe(404);

    // PC-B user clicks Unlink button on PC
    const pcUnpairRes = await request.post(`/api/sessions/${encodeURIComponent(tokenB)}/unpair`);
    expect(pcUnpairRes.status).toBe(200);
    expect(pcUnpairRes.body.whatsappLinked).toBe(false);
  });

  it('8. Meta Cloud API verification and Twilio TwiML webhook', async () => {
    const pcRes = await request.post('/api/sessions').send({ pcId: 'TWILIO-PC-01' });
    const pin = pcRes.body.pin;

    // Meta GET verification challenge
    const verifyRes = await request
      .get('/api/whatsapp/webhook')
      .query({
        'hub.mode': 'subscribe',
        'hub.verify_token': 'qrshareit-whatsapp-verify',
        'hub.challenge': 'challenge_12345'
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.text).toBe('challenge_12345');

    // Twilio POST webhook PAIR command -> returns TwiML
    const twilioRes = await request
      .post('/api/whatsapp/twilio')
      .type('form')
      .send({
        From: 'whatsapp:+919111222333',
        Body: `PAIR ${pin}`,
        NumMedia: '0'
      });
    expect(twilioRes.status).toBe(200);
    expect(twilioRes.headers['content-type']).toContain('text/xml');
    expect(twilioRes.text).toContain('<Response><Message>');
    expect(twilioRes.text).toContain('TWILIO-PC-01');
  });

  it('9. Two-way PC <-> Mobile file and text data sharing', async () => {
    const createRes = await request.post('/api/sessions').send({ pcId: 'BIDIR-PC-01' });
    const token = createRes.body.token;
    const encodedToken = encodeURIComponent(token);

    // PC sends a PDF to Mobile
    const pcFileRes = await request
      .post(`/api/sessions/${encodedToken}/files`)
      .field('sender', 'pc')
      .attach('files', Buffer.from('%PDF-1.4 Lecture Slides'), 'Slides.pdf');
    expect(pcFileRes.status).toBe(201);
    expect(pcFileRes.body.files[0].sender).toBe('pc');

    // PC sends a text snippet/link to Mobile
    const pcTextRes = await request
      .post(`/api/sessions/${encodedToken}/text`)
      .send({ text: 'https://example.com/lab-notes', sender: 'pc', title: 'LabLink' });
    expect(pcTextRes.status).toBe(201);
    expect(pcTextRes.body.file.sender).toBe('pc');
    expect(pcTextRes.body.file.originalName).toBe('LabLink.txt');

    // Mobile sends a text snippet back to PC
    const mobileTextRes = await request
      .post(`/api/sessions/${encodedToken}/text`)
      .send({ text: 'Mobile quick note', sender: 'mobile' });
    expect(mobileTextRes.status).toBe(201);
    expect(mobileTextRes.body.file.sender).toBe('mobile');

    // Both PC and Mobile read the shared session items with accurate sender tags
    const infoRes = await request.get(`/api/sessions/${encodedToken}`);
    expect(infoRes.status).toBe(200);
    expect(infoRes.body.files.length).toBe(3);

    const pcItems = infoRes.body.files.filter((f: any) => f.sender === 'pc');
    const mobileItems = infoRes.body.files.filter((f: any) => f.sender === 'mobile');
    expect(pcItems.length).toBe(2);
    expect(mobileItems.length).toBe(1);

    // Mobile downloads text content sent by PC
    const previewRes = await request.get(`/api/files/${pcTextRes.body.file.id}?preview=true`);
    expect(previewRes.status).toBe(200);
    expect(previewRes.text).toBe('https://example.com/lab-notes');

    // Chunked uploads from Mobile followed by PC keep all previous files intact
    const mChunkRes = await request
      .post(`/api/sessions/${encodedToken}/files/chunk`)
      .field('fileId', 'm-chunk-1')
      .field('chunkIndex', '0')
      .field('totalChunks', '1')
      .field('originalName', 'MobilePhoto.png')
      .field('mimeType', 'image/png')
      .field('totalSize', '10')
      .field('sender', 'mobile')
      .attach('chunk', Buffer.from('png-bytes!'), 'MobilePhoto.png');
    expect(mChunkRes.status).toBe(201);
    expect(mChunkRes.body.files.length).toBe(4);

    const pChunkRes = await request
      .post(`/api/sessions/${encodedToken}/files/chunk`)
      .field('fileId', 'pc-chunk-1')
      .field('chunkIndex', '0')
      .field('totalChunks', '1')
      .field('originalName', 'PCPhoto.jpg')
      .field('mimeType', 'image/jpeg')
      .field('totalSize', '10')
      .field('sender', 'pc')
      .attach('chunk', Buffer.from('jpg-bytes!'), 'PCPhoto.jpg');
    expect(pChunkRes.status).toBe(201);
    expect(pChunkRes.body.files.length).toBe(5);
  });
});
