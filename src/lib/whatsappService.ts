import type { NotificationLog, PlayerRecord, WhatsAppEventType } from '../types/club';
import { formatNowTimestamp } from '../utils/storage';
import { auth } from './firebase';

export interface WhatsAppStatusResponse {
  provider: string;
  configured: boolean;
  enabled: boolean;
  adminWhatsapp: string;
  templateConfigured: boolean;
  apiVersion: string;
  totalLogs: number;
}

export interface ServerDeliveryLog {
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

const clientDispatchedKeys = new Set<string>();

async function getOptionalIdToken(): Promise<string | null> {
  try {
    if (!auth.currentUser) return null;
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}

export function buildPaymentSuccessAlertText(player: PlayerRecord, timestamp?: string): string {
  const dt = timestamp || player.submittedAt || formatNowTimestamp();
  return [
    'MOTI MATA CRICKET CLUB – PAYMENT ALERT',
    '',
    'A new player has successfully completed registration payment.',
    '',
    `Player Name: ${player.name}`,
    '',
    `Registration ID: ${player.regId}`,
    '',
    `Mobile Number: ${player.mobile}`,
    '',
    `Player Role: ${player.role}`,
    '',
    `Jersey Name: ${player.jerseyName}`,
    '',
    `Jersey Number: ${player.jerseyNum}`,
    '',
    `Jersey Size: ${player.jerseySize}`,
    '',
    `Payment Amount: ₹${player.amount}`,
    '',
    `Transaction ID: ${player.utrNumber}`,
    '',
    'Payment Status: SUCCESSFUL',
    '',
    `Date & Time: ${dt}`,
    '',
    'Please check the Admin Dashboard.',
  ].join('\n');
}

export async function fetchWhatsAppStatus(): Promise<WhatsAppStatusResponse | null> {
  try {
    const resp = await fetch('/api/notifications/whatsapp/status', {
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return null;
    return (await resp.json()) as WhatsAppStatusResponse;
  } catch {
    return null;
  }
}

export async function fetchServerNotificationLogs(): Promise<ServerDeliveryLog[]> {
  const token = await getOptionalIdToken();
  if (!token) return [];
  try {
    const resp = await fetch('/api/notifications/logs', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as { logs?: ServerDeliveryLog[] };
    return Array.isArray(data.logs) ? data.logs : [];
  } catch {
    return [];
  }
}

export async function updateServerWhatsAppConfig(
  adminWhatsapp: string,
  enabled: boolean,
): Promise<{ ok: boolean; error?: string; adminWhatsapp?: string; enabled?: boolean }> {
  const token = await getOptionalIdToken();
  if (!token) {
    return {
      ok: false,
      error: 'Sign in with the authorised club admin Google account to update server notification settings.',
    };
  }
  try {
    const resp = await fetch('/api/notifications/whatsapp/config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ adminWhatsapp, enabled }),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      error?: string;
      adminWhatsapp?: string;
      enabled?: boolean;
    };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Could not update WhatsApp server config.' };
    }
    return {
      ok: true,
      adminWhatsapp: data.adminWhatsapp,
      enabled: data.enabled,
    };
  } catch {
    return { ok: false, error: 'Network error while updating WhatsApp server config.' };
  }
}

export async function dispatchWhatsAppAlert(
  eventType: WhatsAppEventType,
  player: PlayerRecord,
  fallbackRecipient: string,
  paymentDateOverride?: string,
): Promise<NotificationLog> {
  const paymentDate = paymentDateOverride || formatNowTimestamp();
  const dedupeKey = `${eventType}:${player.regId}:${player.utrNumber || 'NO_UTR'}`;

  if (clientDispatchedKeys.has(dedupeKey)) {
    return {
      id: `wa-dup-${Date.now()}-${eventType}`,
      channel: 'WhatsApp',
      eventType,
      recipient: fallbackRecipient,
      status: 'SKIPPED_DUPLICATE',
      message: `${eventType.replaceAll('_', ' ')} skipped (already sent for ${player.regId}).`,
      timestamp: paymentDate,
      reason: 'Duplicate prevented on client.',
    };
  }

  const token = await getOptionalIdToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const resp = await fetch('/api/notifications/whatsapp', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        eventType,
        regId: player.regId,
        playerId: player.id,
        playerName: player.name,
        playerMobile: player.mobile,
        playerRole: player.role,
        jerseyName: player.jerseyName,
        jerseyNum: player.jerseyNum,
        jerseySize: player.jerseySize,
        amount: player.amount,
        utrNumber: player.utrNumber,
        paymentStatus: player.paymentStatus,
        paymentDate,
      }),
    });

    const data = (await resp.json().catch(() => ({}))) as {
      status?: NotificationLog['status'];
      error?: string;
      log?: ServerDeliveryLog;
    };

    if (resp.ok || resp.status === 202) {
      clientDispatchedKeys.add(dedupeKey);
    }

    if (data.log) {
      return {
        id: data.log.id,
        channel: 'WhatsApp',
        eventType,
        recipient: data.log.recipient || fallbackRecipient,
        status: data.log.status,
        message:
          eventType === 'PAYMENT_SUCCESSFUL'
            ? data.log.messagePreview
            : `${eventType.replaceAll('_', ' ')} — ${player.name} (${player.regId} • #${player.jerseyNum})`,
        timestamp: data.log.timestamp || paymentDate,
        providerMessageId: data.log.providerMessageId,
        reason: data.log.reason,
      };
    }

    return {
      id: `wa-err-${Date.now()}-${eventType}`,
      channel: 'WhatsApp',
      eventType,
      recipient: fallbackRecipient,
      status: resp.status === 401 ? 'QUEUED' : 'FAILED',
      message: `${eventType.replaceAll('_', ' ')} — ${player.name} (${player.regId})`,
      timestamp: paymentDate,
      reason:
        data.error ||
        (resp.status === 401
          ? 'Sign in as Admin to send verified payment alerts via WhatsApp Cloud API.'
          : `HTTP ${resp.status}`),
    };
  } catch {
    return {
      id: `wa-offline-${Date.now()}-${eventType}`,
      channel: 'WhatsApp',
      eventType,
      recipient: fallbackRecipient,
      status: 'QUEUED',
      message:
        eventType === 'PAYMENT_SUCCESSFUL'
          ? buildPaymentSuccessAlertText(player, paymentDate)
          : `${eventType.replaceAll('_', ' ')} — ${player.name} (${player.regId})`,
      timestamp: paymentDate,
      reason: 'WhatsApp backend endpoint unreachable; saved in local notification log.',
    };
  }
}
