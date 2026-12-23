import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_ADMIN_EMAIL = 'chavhankrushna98@gmail.com';
const DEFAULT_ADMIN_WHATSAPP = '+91 9579326524';
const MAX_LOGS = 200;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_PUBLIC = 20;

export type WhatsAppEventType =
  | 'NEW_REGISTRATION'
  | 'PAYMENT_SUCCESSFUL'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_VERIFICATION_REQUEST'
  | 'PAYMENT_APPROVED'
  | 'PAYMENT_REJECTED'
  | 'NEW_PROFILE_CREATED';

const ALL_EVENTS = new Set<WhatsAppEventType>([
  'NEW_REGISTRATION',
  'PAYMENT_SUCCESSFUL',
  'PAYMENT_PENDING',
  'PAYMENT_FAILED',
  'PAYMENT_VERIFICATION_REQUEST',
  'PAYMENT_APPROVED',
  'PAYMENT_REJECTED',
  'NEW_PROFILE_CREATED',
]);

const ADMIN_ONLY_EVENTS = new Set<WhatsAppEventType>([
  'PAYMENT_SUCCESSFUL',
  'PAYMENT_APPROVED',
  'PAYMENT_REJECTED',
  'NEW_PROFILE_CREATED',
]);

interface DeliveryLog {
  id: string;
  eventType: WhatsAppEventType;
  dedupeKey: string;
  channel: 'WhatsApp';
  recipient: string;
  regId: string;
  playerName: string;
  status: 'SENT' | 'SKIPPED_DUPLICATE' | 'NOT_CONFIGURED' | 'DISABLED' | 'FAILED';
  providerMessageId?: string;
  reason?: string;
  messagePreview: string;
  timestamp: string;
}

interface WhatsAppServerConfig {
  adminWhatsapp: string;
  enabled: boolean;
  templateName: string;
  templateLang: string;
  apiVersion: string;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

function loadFirebaseWebApiKey(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return '';
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { apiKey?: string };
    return typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_WEB_API_KEY = loadFirebaseWebApiKey();

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function isValidPhoneFormat(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function formatDisplayPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_ADMIN_WHATSAPP;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2)}`;
  }
  if (digits.length === 10) {
    return `+91 ${digits}`;
  }
  return trimmed.startsWith('+') ? trimmed : `+${digits}`;
}

function safeApiVersion(raw: string | undefined): string {
  const v = (raw || 'v21.0').trim();
  return /^v\d{2}\.\d$/.test(v) ? v : 'v21.0';
}

function safePhoneNumberId(raw: string | undefined): string {
  const id = (raw || '').trim();
  return /^[0-9]{5,30}$/.test(id) ? id : '';
}

function isCloudApiConfigured(): boolean {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneId = safePhoneNumberId(process.env.WHATSAPP_PHONE_NUMBER_ID);
  return Boolean(token && phoneId);
}

const serverConfig: WhatsAppServerConfig = {
  adminWhatsapp: formatDisplayPhone(
    process.env.WHATSAPP_ADMIN_NUMBER || DEFAULT_ADMIN_WHATSAPP,
  ),
  enabled: true,
  templateName: sanitizeText(process.env.WHATSAPP_TEMPLATE_NAME || '', 80),
  templateLang: /^[a-z]{2}(_[A-Z]{2})?$/.test((process.env.WHATSAPP_TEMPLATE_LANG || '').trim())
    ? (process.env.WHATSAPP_TEMPLATE_LANG || 'en').trim()
    : 'en',
  apiVersion: safeApiVersion(process.env.WHATSAPP_API_VERSION),
};

const deliveryLogs: DeliveryLog[] = [];
const processedKeys = new Set<string>();
const ipBuckets = new Map<string, { count: number; resetAt: number }>();

function appendLog(entry: DeliveryLog): void {
  deliveryLogs.unshift(entry);
  if (deliveryLogs.length > MAX_LOGS) {
    deliveryLogs.length = MAX_LOGS;
  }
}

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const current = ipBuckets.get(ipKey);
  if (!current || now > current.resetAt) {
    ipBuckets.set(ipKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > RATE_LIMIT_MAX_PUBLIC;
}

async function verifyAdminBearer(req: Request): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096 || !FIREBASE_WEB_API_KEY) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email || user.emailVerified !== true) return null;
    if (user.email.toLowerCase() !== DEFAULT_ADMIN_EMAIL.toLowerCase()) return null;
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: true,
    };
  } catch {
    return null;
  }
}

interface NotificationPayload {
  eventType: WhatsAppEventType;
  regId: string;
  playerName: string;
  playerMobile: string;
  playerRole: string;
  jerseyName: string;
  jerseyNum: string;
  jerseySize: string;
  amount: number;
  utrNumber: string;
  paymentStatus: string;
  paymentDate: string;
  playerId?: string;
}

function formatPaymentSuccessMessage(p: NotificationPayload): string {
  return [
    'MOTI MATA CRICKET CLUB – PAYMENT ALERT',
    '',
    'A new player has successfully completed registration payment.',
    '',
    `Player Name: ${p.playerName}`,
    '',
    `Registration ID: ${p.regId}`,
    '',
    `Mobile Number: ${p.playerMobile}`,
    '',
    `Player Role: ${p.playerRole}`,
    '',
    `Jersey Name: ${p.jerseyName}`,
    '',
    `Jersey Number: ${p.jerseyNum}`,
    '',
    `Jersey Size: ${p.jerseySize}`,
    '',
    `Payment Amount: ₹${p.amount}`,
    '',
    `Transaction ID: ${p.utrNumber}`,
    '',
    'Payment Status: SUCCESSFUL',
    '',
    `Date & Time: ${p.paymentDate}`,
    '',
    'Please check the Admin Dashboard.',
  ].join('\n');
}

function buildWhatsAppMessage(p: NotificationPayload): string {
  if (p.eventType === 'PAYMENT_SUCCESSFUL') {
    return formatPaymentSuccessMessage(p);
  }

  const headerMap: Record<Exclude<WhatsAppEventType, 'PAYMENT_SUCCESSFUL'>, string> = {
    NEW_REGISTRATION: 'NEW PLAYER REGISTRATION',
    PAYMENT_PENDING: 'PENDING PAYMENT ALERT',
    PAYMENT_FAILED: 'PAYMENT FAILED ALERT',
    PAYMENT_VERIFICATION_REQUEST: 'PAYMENT VERIFICATION REQUEST',
    PAYMENT_APPROVED: 'PAYMENT APPROVED',
    PAYMENT_REJECTED: 'PAYMENT REJECTED',
    NEW_PROFILE_CREATED: 'NEW PLAYER PROFILE CREATED',
  };

  const title = headerMap[p.eventType];
  return [
    `MOTI MATA CRICKET CLUB – ${title}`,
    '',
    `Player Name: ${p.playerName}`,
    `Registration ID: ${p.regId}`,
    p.playerId ? `Player ID: ${p.playerId}` : null,
    `Mobile Number: ${p.playerMobile}`,
    `Player Role: ${p.playerRole}`,
    `Jersey Name: ${p.jerseyName}`,
    `Jersey Number: ${p.jerseyNum}`,
    `Jersey Size: ${p.jerseySize}`,
    `Payment Amount: ₹${p.amount}`,
    `Transaction ID: ${p.utrNumber}`,
    `Payment Status: ${p.paymentStatus}`,
    `Date & Time: ${p.paymentDate}`,
    '',
    'Please check the Admin Dashboard.',
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}

async function sendViaMetaCloudApi(
  toDigits: string,
  messageBody: string,
  payload: NotificationPayload,
): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = safePhoneNumberId(process.env.WHATSAPP_PHONE_NUMBER_ID);
  if (!token || !phoneNumberId) {
    return { ok: false, error: 'WhatsApp Business Cloud API credentials are not configured.' };
  }

  // Strictly fixed allowlisted Meta Graph API endpoint
  const url = `https://graph.facebook.com/${serverConfig.apiVersion}/${phoneNumberId}/messages`;

  const useTemplate = Boolean(
    serverConfig.templateName &&
      (payload.eventType === 'PAYMENT_SUCCESSFUL' || payload.eventType === 'PAYMENT_APPROVED'),
  );

  const requestBody = useTemplate
    ? {
        messaging_product: 'whatsapp',
        to: toDigits,
        type: 'template',
        template: {
          name: serverConfig.templateName,
          language: { code: serverConfig.templateLang },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: payload.playerName },
                { type: 'text', text: payload.regId },
                { type: 'text', text: payload.playerMobile },
                { type: 'text', text: payload.playerRole },
                { type: 'text', text: payload.jerseyName },
                { type: 'text', text: payload.jerseyNum },
                { type: 'text', text: payload.jerseySize },
                { type: 'text', text: `₹${payload.amount}` },
                { type: 'text', text: payload.utrNumber },
                { type: 'text', text: payload.paymentDate },
              ],
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toDigits,
        type: 'text',
        text: {
          preview_url: false,
          body: messageBody,
        },
      };

  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const data = (await resp.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!resp.ok) {
      return {
        ok: false,
        error: sanitizeText(data.error?.message || `Meta API HTTP ${resp.status}`, 200),
      };
    }

    return {
      ok: true,
      messageId: data.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      ok: false,
      error: sanitizeText(err instanceof Error ? err.message : 'Network error', 200),
    };
  }
}

function nowFormatted(): string {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Public status endpoint (never exposes secrets)
  app.get('/api/notifications/whatsapp/status', (_req: Request, res: Response) => {
    res.json({
      provider: 'Meta WhatsApp Business Cloud API',
      configured: isCloudApiConfigured(),
      enabled: serverConfig.enabled,
      adminWhatsapp: serverConfig.adminWhatsapp,
      templateConfigured: Boolean(serverConfig.templateName),
      apiVersion: serverConfig.apiVersion,
      totalLogs: deliveryLogs.length,
    });
  });

  // Admin-only: Update official Admin WhatsApp notification recipient & toggle
  app.put('/api/notifications/whatsapp/config', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearer(req);
    if (!admin) {
      res.status(401).json({ error: 'Authorized club admin Google sign-in required.' });
      return;
    }

    const body = req.body as { adminWhatsapp?: unknown; enabled?: unknown };
    if (typeof body.adminWhatsapp === 'string') {
      if (!isValidPhoneFormat(body.adminWhatsapp)) {
        res.status(400).json({ error: 'Enter a valid WhatsApp number with 10 to 15 digits.' });
        return;
      }
      serverConfig.adminWhatsapp = formatDisplayPhone(body.adminWhatsapp);
    }
    if (typeof body.enabled === 'boolean') {
      serverConfig.enabled = body.enabled;
    }

    res.json({
      adminWhatsapp: serverConfig.adminWhatsapp,
      enabled: serverConfig.enabled,
      configured: isCloudApiConfigured(),
    });
  });

  // Admin-only: Retrieve server-side WhatsApp delivery logs
  app.get('/api/notifications/logs', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearer(req);
    if (!admin) {
      res.status(401).json({ error: 'Authorized club admin Google sign-in required.' });
      return;
    }
    res.json({ logs: deliveryLogs });
  });

  // Dispatch WhatsApp Business Cloud API alert to configured Admin number
  app.post('/api/notifications/whatsapp', async (req: Request, res: Response) => {
    const raw = (req.body ?? {}) as Record<string, unknown>;
    const eventType = sanitizeText(raw.eventType, 40) as WhatsAppEventType;

    if (!ALL_EVENTS.has(eventType)) {
      res.status(400).json({ error: 'Unsupported WhatsApp notification event type.' });
      return;
    }

    // Verified payment / admin approval events require authenticated Admin Bearer token
    if (ADMIN_ONLY_EVENTS.has(eventType)) {
      const admin = await verifyAdminBearer(req);
      if (!admin) {
        res.status(401).json({
          error: 'Authorized admin sign-in required for verified payment and profile events.',
        });
        return;
      }
    } else {
      const clientIp = req.ip || 'unknown';
      if (isRateLimited(clientIp)) {
        res.status(429).json({ error: 'Too many notification requests. Please wait a minute.' });
        return;
      }
    }

    const regId = sanitizeText(raw.regId, 32);
    const playerName = sanitizeText(raw.playerName, 80);
    const playerMobile = sanitizeText(raw.playerMobile, 20);
    const playerRole = sanitizeText(raw.playerRole, 32);
    const jerseyName = sanitizeText(raw.jerseyName, 24).toUpperCase();
    const jerseyNum = sanitizeText(raw.jerseyNum, 3);
    const jerseySize = sanitizeText(raw.jerseySize, 8);
    const utrNumber = sanitizeText(raw.utrNumber, 40);
    const paymentStatus = sanitizeText(raw.paymentStatus, 32).toUpperCase();
    const paymentDate = sanitizeText(raw.paymentDate, 40) || nowFormatted();
    const playerId = sanitizeText(raw.playerId, 32) || undefined;
    const rawAmount = Number(raw.amount);
    const amount = Number.isFinite(rawAmount) && rawAmount >= 0 && rawAmount <= 100_000 ? rawAmount : 401;

    if (!regId || !playerName || !/^[A-Za-z0-9\-]+$/.test(regId)) {
      res.status(400).json({ error: 'Valid regId and playerName are required.' });
      return;
    }
    if (!/^[0-9]{1,3}$/.test(jerseyNum)) {
      res.status(400).json({ error: 'Jersey number must be 1 to 3 digits (0–999).' });
      return;
    }
    if (
      (eventType === 'PAYMENT_SUCCESSFUL' || eventType === 'PAYMENT_APPROVED') &&
      paymentStatus !== 'SUCCESSFUL'
    ) {
      res.status(400).json({
        error: 'Successful payment alerts require verified paymentStatus === SUCCESSFUL.',
      });
      return;
    }

    // Strict server-side deduplication key
    const dedupeKey = `${eventType}:${regId}:${utrNumber || 'NO_UTR'}`;
    const payload: NotificationPayload = {
      eventType,
      regId,
      playerName,
      playerMobile: playerMobile || 'Not Provided',
      playerRole: playerRole || 'All-Rounder',
      jerseyName: jerseyName || 'PLAYER',
      jerseyNum,
      jerseySize: jerseySize || 'L',
      amount,
      utrNumber: utrNumber || 'N/A',
      paymentStatus: paymentStatus || 'PENDING VERIFICATION',
      paymentDate,
      playerId,
    };
    const messageBody = buildWhatsAppMessage(payload);

    if (processedKeys.has(dedupeKey)) {
      const dupLog: DeliveryLog = {
        id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        eventType,
        dedupeKey,
        channel: 'WhatsApp',
        recipient: serverConfig.adminWhatsapp,
        regId,
        playerName,
        status: 'SKIPPED_DUPLICATE',
        reason: 'Duplicate alert prevented by server idempotency check.',
        messagePreview: messageBody,
        timestamp: nowFormatted(),
      };
      appendLog(dupLog);
      res.status(200).json({ ok: true, status: 'SKIPPED_DUPLICATE', log: dupLog });
      return;
    }

    if (!serverConfig.enabled) {
      const disabledLog: DeliveryLog = {
        id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        eventType,
        dedupeKey,
        channel: 'WhatsApp',
        recipient: serverConfig.adminWhatsapp,
        regId,
        playerName,
        status: 'DISABLED',
        reason: 'WhatsApp alerts are currently disabled in Admin Settings.',
        messagePreview: messageBody,
        timestamp: nowFormatted(),
      };
      appendLog(disabledLog);
      res.status(200).json({ ok: true, status: 'DISABLED', log: disabledLog });
      return;
    }

    const toDigits = normalizePhoneDigits(serverConfig.adminWhatsapp);
    if (!isCloudApiConfigured()) {
      processedKeys.add(dedupeKey);
      const queuedLog: DeliveryLog = {
        id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        eventType,
        dedupeKey,
        channel: 'WhatsApp',
        recipient: serverConfig.adminWhatsapp,
        regId,
        playerName,
        status: 'NOT_CONFIGURED',
        reason:
          'Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in server secrets to deliver live WhatsApp Business Cloud API messages.',
        messagePreview: messageBody,
        timestamp: nowFormatted(),
      };
      appendLog(queuedLog);
      res.status(202).json({ ok: false, status: 'NOT_CONFIGURED', log: queuedLog });
      return;
    }

    const result = await sendViaMetaCloudApi(toDigits, messageBody, payload);
    if (result.ok) {
      processedKeys.add(dedupeKey);
    }

    const finalLog: DeliveryLog = {
      id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      eventType,
      dedupeKey,
      channel: 'WhatsApp',
      recipient: serverConfig.adminWhatsapp,
      regId,
      playerName,
      status: result.ok ? 'SENT' : 'FAILED',
      providerMessageId: result.messageId,
      reason: result.error,
      messagePreview: messageBody,
      timestamp: nowFormatted(),
    };
    appendLog(finalLog);

    res.status(result.ok ? 200 : 502).json({
      ok: result.ok,
      status: finalLog.status,
      log: finalLog,
    });
  });

  // Error handler for malformed JSON bodies
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  // Mount Vite in development or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Moti Mata Cricket Club server running on http://localhost:${port}`);
  });
}

void createServer();
