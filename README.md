# ShinchanIt — Login-Free QR & WhatsApp File & Data Sharing System

**ShinchanIt** is a Crayon Shin-chan themed, privacy-first web application built for fast, login-free file and data sharing across shared PCs and study desks. Users scan a temporary QR code to connect their phone and share files or notes directly — with optional **WhatsApp Bot Pairing** as a secondary transfer method, without ever logging into personal accounts on a public computer.

🌐 **Live Demo Website**: [https://shinchanit.vercel.app/](https://shinchanit.vercel.app/)  
🐙 **GitHub Repository**: [https://github.com/adiitya20/quickshare](https://github.com/adiitya20/quickshare)

---

## 🌟 Solution Overview

1. **Scan QR**: Each PC opens `/pc` and displays a unique, temporary QR code (plus an optional 6-digit pairing PIN).
2. **Connect & Share**:
   - **Primary Flow (Scan QR)**: Scan the QR code with your phone camera, select your files, and send them directly to that PC.
   - **Optional Secondary Flow (WhatsApp Bot)**: Switch to the WhatsApp tab, scan the bot QR to send `PAIR <PIN>`, and forward files in chat.
3. **Access & Download**: Files and text notes arrive in real time on the PC via WebSockets and 2-second background sync for instant preview, copying, or downloading.
4. **Done & Cleaned**: Send `UNPAIR` in WhatsApp, click **Unlink** on the PC, or wait for timer expiry — all files and phone links are permanently wiped.

---

## 💬 Optional: Multi-PC WhatsApp Integration

You can connect **ShinchanIt** to real WhatsApp in any of 3 ways (zero changes to PC clients):

### Option 1: Free Standalone Bot (`whatsapp-bridge/`)
Uses one spare Android phone/SIM for all shared PCs:
```bash
cd whatsapp-bridge
npm install
# Set SHINCHANIT_API_URL=http://localhost:5000 (or your Vercel URL) in .env
npm start
```
Scan the terminal QR code **once** with the lab's bot phone. Set `WHATSAPP_BOT_NUMBER` in `server/.env` to that bot phone number.

### Option 2: Meta WhatsApp Business Cloud API
- Set `WHATSAPP_BOT_NUMBER`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_META_ACCESS_TOKEN`, `WHATSAPP_META_PHONE_NUMBER_ID` (and optional `WHATSAPP_META_APP_SECRET`) in `server/.env`.
- Point your Meta Webhook URL to `https://<your-domain>/api/whatsapp/webhook`.

### Option 3: Twilio WhatsApp Sandbox / Business
- Set `WHATSAPP_BOT_NUMBER` (e.g. `+14155238886`), `TWILIO_ACCOUNT_SID`, and `TWILIO_AUTH_TOKEN` in `server/.env`.
- Point Twilio's "When a message comes in" webhook to `https://<your-domain>/api/whatsapp/twilio`.

---

## 🔒 Privacy & Security Features

- **No Personal Accounts on Lab PCs**: Zero WhatsApp Web, email, or cloud logins.
- **1-PC Phone Binding**: One phone can only be linked to one PC at a time; pairing a new PC automatically unlinks the old one, and another student cannot hijack an active paired PC.
- **Masked Phone Display**: The PC screen only shows `••••3210` (last 4 digits).
- **Cryptographic Signed Capability Tokens**: HMAC-SHA256 signed tokens for stateless verification.
- **Strict File Validation**: Blocks `.exe`, `.bat`, `.cmd`, `.sh`, `.ps1`, `.js`, `.vbs`, `.msi`, etc. Allows `.pdf`, `.doc`, `.docx`, `.ppt`, `.pptx`, `.jpg`, `.jpeg`, `.png`, `.webp`, `.txt`.
- **Automated Background Cleanup**: Purges files, sessions, and phone pairings upon expiry.

---

## 🚀 Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and customize `WHATSAPP_BOT_NUMBER` if using a real bot.

### 3. Run Development Servers
```bash
npm run dev
```
- **Frontend Home**: `http://localhost:5173`
- **PC Sharing Dashboard**: `http://localhost:5173/pc`
- **Backend API**: `http://localhost:5000/api/health`

### 4. Run Automated Tests
```bash
npm run test --prefix server
```
