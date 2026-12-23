import {
  DASHBOARD_BASELINE,
  INITIAL_CLUB_STATE,
  INITIAL_PLAYERS,
  INITIAL_TEAMS,
  TOURNAMENT_FEE,
} from '../data/seedData';
import type { ClubState, PlayerRecord } from '../types/club';

const STORAGE_KEY = 'mmcc_club_state_v1';

/** Strict jersey number regex matching firebase-blueprint.json & firestore.rules: 0 to 999 (1–3 digits only). */
export const JERSEY_NUMBER_REGEX = /^[0-9]{1,3}$/;

export interface JerseyValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function validateJerseyNumber(raw: string): JerseyValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Jersey Number is mandatory (enter 0 to 999).',
    };
  }
  if (!JERSEY_NUMBER_REGEX.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      error: 'Digits only (0–999, maximum 3 digits). Letters and special characters are not allowed.',
    };
  }
  const numeric = Number.parseInt(trimmed, 10);
  if (Number.isNaN(numeric) || numeric < 0 || numeric > 999) {
    return {
      valid: false,
      normalized: '',
      error: 'Jersey Number must be between 0 and 999.',
    };
  }
  return { valid: true, normalized: trimmed };
}

export function sanitizeJerseyInput(raw: string): string {
  // Keep only digits, capped at 3 digits (0–999). Does not strip valid 3-digit numbers.
  return raw.replace(/[^0-9]/g, '').slice(0, 3);
}

export function normalizeJerseyDisplay(num: string | number): string {
  const cleaned = String(num ?? '').trim();
  if (!cleaned) return '0';
  return cleaned;
}

export function jerseyNumbersMatch(a: string, b: string): boolean {
  const na = Number.parseInt(String(a).trim(), 10);
  const nb = Number.parseInt(String(b).trim(), 10);
  if (Number.isNaN(na) || Number.isNaN(nb)) return false;
  return na === nb;
}

export function slugifyTeamId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || `team-${Date.now()}`;
}

export function deriveShortCode(name: string): string {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'MCL';
  if (words.length === 1) return words[0].slice(0, 3);
  return words
    .map((w) => w[0])
    .join('')
    .slice(0, 4);
}

export function loadClubState(): ClubState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CLUB_STATE;
    const parsed = JSON.parse(raw) as Partial<ClubState>;
    if (!Array.isArray(parsed.players) || parsed.players.length === 0) {
      return INITIAL_CLUB_STATE;
    }
    return {
      players: parsed.players,
      teams:
        Array.isArray(parsed.teams) && parsed.teams.length > 0
          ? parsed.teams
          : INITIAL_TEAMS,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : INITIAL_CLUB_STATE.notifications,
      updateRequests: Array.isArray(parsed.updateRequests) ? parsed.updateRequests : [],
      settings: {
        ...INITIAL_CLUB_STATE.settings,
        ...(parsed.settings ?? {}),
        restrictDuplicateJerseyNumbers:
          parsed.settings?.restrictDuplicateJerseyNumbers ?? false,
      },
    };
  } catch {
    return INITIAL_CLUB_STATE;
  }
}

export function saveClubState(state: ClubState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    try {
      const stripped: ClubState = {
        ...state,
        players: state.players.map((p) => ({
          ...p,
          aadhaarFrontData: undefined,
          aadhaarBackData: undefined,
          paymentScreenshotData: undefined,
          fullPhoto: undefined,
        })),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stripped));
    } catch {
      // Ignore persistent storage failure
    }
  }
}

export function computeDashboardStats(players: PlayerRecord[]) {
  const initTotal = INITIAL_PLAYERS.length;
  const initApproved = INITIAL_PLAYERS.filter((p) => p.approvalStatus === 'APPROVED').length;
  const initPendingReg = INITIAL_PLAYERS.filter((p) => p.approvalStatus === 'PENDING').length;
  const initPaid = INITIAL_PLAYERS.filter((p) => p.paymentStatus === 'SUCCESSFUL').length;
  const initPendingPay = INITIAL_PLAYERS.filter(
    (p) => p.paymentStatus === 'PENDING VERIFICATION',
  ).length;
  const initBat = INITIAL_PLAYERS.filter((p) => p.role === 'Batsman').length;
  const initBowl = INITIAL_PLAYERS.filter((p) => p.role === 'Bowler').length;
  const initWk = INITIAL_PLAYERS.filter((p) => p.role === 'Wicket Keeper').length;
  const initAr = INITIAL_PLAYERS.filter((p) => p.role === 'All-Rounder').length;

  const totalPlayers = DASHBOARD_BASELINE.totalPlayers + (players.length - initTotal);
  const successfulRegs =
    DASHBOARD_BASELINE.successfulRegs +
    (players.filter((p) => p.approvalStatus === 'APPROVED').length - initApproved);
  const pendingRegs = Math.max(
    0,
    DASHBOARD_BASELINE.pendingRegs +
      (players.filter((p) => p.approvalStatus === 'PENDING').length - initPendingReg),
  );
  const successfulPayments =
    DASHBOARD_BASELINE.successfulPayments +
    (players.filter((p) => p.paymentStatus === 'SUCCESSFUL').length - initPaid);
  const pendingPayments = Math.max(
    0,
    DASHBOARD_BASELINE.pendingPayments +
      (players.filter((p) => p.paymentStatus === 'PENDING VERIFICATION').length - initPendingPay),
  );
  const totalRevenue = successfulPayments * TOURNAMENT_FEE;
  const batsmen =
    DASHBOARD_BASELINE.batsmen +
    (players.filter((p) => p.role === 'Batsman').length - initBat);
  const bowlers =
    DASHBOARD_BASELINE.bowlers +
    (players.filter((p) => p.role === 'Bowler').length - initBowl);
  const wicketKeepers =
    DASHBOARD_BASELINE.wicketKeepers +
    (players.filter((p) => p.role === 'Wicket Keeper').length - initWk);
  const allRounders =
    DASHBOARD_BASELINE.allRounders +
    (players.filter((p) => p.role === 'All-Rounder').length - initAr);

  return {
    totalPlayers,
    successfulRegs,
    pendingRegs,
    successfulPayments,
    pendingPayments,
    totalRevenue,
    batsmen,
    bowlers,
    wicketKeepers,
    allRounders,
  };
}

export function formatIndianCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  if (isoDate.includes('/')) return isoDate;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatNowTimestamp(): string {
  const now = new Date();
  return now.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function exportPlayersCsv(players: PlayerRecord[]): void {
  const headers = [
    'Player ID',
    'Reg ID',
    'Full Name',
    'Father Name',
    'DOB',
    'Role',
    'Experience',
    'Batting Style',
    'Bowling Style',
    'Jersey Name',
    'Jersey Number',
    'Jersey Size',
    'Village/City',
    'Mobile',
    'WhatsApp',
    'Email',
    'Aadhaar Status',
    'Payment Mode',
    'UTR Number',
    'Amount (INR)',
    'Payment Status',
    'Approval Status',
    'Submitted At',
  ];

  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = players.map((p) =>
    [
      p.id,
      p.regId,
      p.name,
      p.fatherName,
      p.dob,
      p.role,
      p.experience,
      p.battingStyle,
      p.bowlingStyle,
      p.jerseyName,
      `#${p.jerseyNum}`,
      p.jerseySize,
      p.village,
      p.mobile,
      p.whatsapp,
      p.email,
      p.aadhaarStatus,
      p.paymentMode,
      p.utrNumber,
      p.amount,
      p.paymentStatus,
      p.approvalStatus,
      p.submittedAt,
    ]
      .map(escape)
      .join(','),
  );

  const csv = [headers.map(escape).join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `MMCC_Players_Payments_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
