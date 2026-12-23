export type PageRoute = 'home' | 'teams' | 'team-detail' | 'register' | 'gallery' | 'admin';

export type PlayerRole = 'Batsman' | 'Bowler' | 'Wicket Keeper' | 'All-Rounder';

export type ApprovalStatus = 'APPROVED' | 'PENDING' | 'REJECTED';

export type PaymentStatus = 'SUCCESSFUL' | 'PENDING VERIFICATION' | 'FAILED';

export type TeamAccentKey =
  | 'royal'
  | 'gold'
  | 'crimson'
  | 'emerald'
  | 'teal'
  | 'indigo'
  | 'orange'
  | 'violet'
  | 'sky'
  | 'maroon';

export interface TeamRosterPlayer {
  id: string;
  name: string;
  jerseyNum: string; // 0-999 (1 to 3 digits)
  role: PlayerRole;
}

export interface TeamRecord {
  id: string;
  name: string;
  shortCode: string;
  ownerName: string;
  captainName: string;
  viceCaptainName: string;
  accentKey: TeamAccentKey;
  tagline: string;
  logoDataUrl?: string;
  jerseyDataUrl?: string;
  sortOrder: number;
  players: TeamRosterPlayer[];
}

export interface PlayerRecord {
  id: string;
  regId: string;
  name: string;
  fatherName: string;
  dob: string; // DD/MM/YYYY or YYYY-MM-DD formatted for display
  gender: string;
  mobile: string;
  whatsapp: string;
  email: string;
  village: string;
  taluka: string;
  district: string;
  state: string;
  fullAddress: string;
  emergencyContact: string;
  role: PlayerRole;
  experience: string;
  battingStyle: string;
  bowlingStyle: string;
  previousTeam: string;
  specialSkills: string;
  jerseyName: string;
  jerseyNum: string; // 0-999 (1 to 3 digits, e.g. '7', '45', '123', '999')
  jerseySize: string;
  photo: string;
  fullPhoto?: string;
  aadhaarFrontName: string;
  aadhaarBackName: string;
  aadhaarFrontData?: string;
  aadhaarBackData?: string;
  aadhaarStatus: 'Front & Back Verified' | 'Front & Back Uploaded' | 'Pending Upload';
  paymentMode: string;
  utrNumber: string;
  paymentScreenshotName?: string;
  paymentScreenshotData?: string;
  amount: number;
  paymentStatus: PaymentStatus;
  approvalStatus: ApprovalStatus;
  submittedAt: string;
}

export interface FranchiseTeam {
  number: string;
  name: string;
  owner: string;
}

export interface MatchFixture {
  id: string;
  label: string;
  dateTime: string;
  teams: string;
  venue: string;
  status: 'UPCOMING';
}

export interface MatchResult {
  id: string;
  stage: string;
  mom: string;
  summary: string;
  margin: string;
}

export interface TeamStanding {
  pos: number;
  team: string;
  played: number;
  won: number;
  lost: number;
  nrr: string;
  pts: number;
}

export type WhatsAppEventType =
  | 'NEW_REGISTRATION'
  | 'PAYMENT_SUCCESSFUL'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_VERIFICATION_REQUEST'
  | 'PAYMENT_APPROVED'
  | 'PAYMENT_REJECTED'
  | 'NEW_PROFILE_CREATED';

export interface NotificationLog {
  id: string;
  channel: string;
  eventType?: WhatsAppEventType;
  recipient: string;
  status: 'SENT' | 'DELIVERED' | 'QUEUED' | 'SKIPPED_DUPLICATE' | 'NOT_CONFIGURED' | 'FAILED' | 'DISABLED';
  message: string;
  timestamp: string;
  providerMessageId?: string;
  reason?: string;
}

export interface ProfileUpdateRequest {
  id: string;
  playerId: string;
  playerName: string;
  field: string;
  requestedChange: string;
  note: string;
  status: 'OPEN' | 'RESOLVED';
  createdAt: string;
}

export interface ClubSettings {
  adminWhatsapp: string;
  adminEmail: string;
  creatorEmail: string;
  smtpHost: string;
  whatsappAlertsEnabled: boolean;
  emailAlertsEnabled: boolean;
  smsAlertsEnabled: boolean;
  autoApproveGalleryOnPayment: boolean;
  restrictDuplicateJerseyNumbers: boolean;
}

export interface ClubStatsBaseline {
  totalPlayers: number;
  successfulRegs: number;
  pendingRegs: number;
  successfulPayments: number;
  pendingPayments: number;
  batsmen: number;
  bowlers: number;
  wicketKeepers: number;
  allRounders: number;
}

export interface ClubState {
  players: PlayerRecord[];
  teams: TeamRecord[];
  notifications: NotificationLog[];
  updateRequests: ProfileUpdateRequest[];
  settings: ClubSettings;
}
