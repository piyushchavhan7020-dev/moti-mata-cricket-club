import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BellRing,
  CheckCircle2,
  Database,
  Eye,
  FileSpreadsheet,
  LogIn,
  LogOut,
  MessageCircle,
  RefreshCw,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CLUB_IMAGES, PAYMENT_RECIPIENT, TOURNAMENT_FEE } from '../data/seedData';
import type {
  ClubSettings,
  NotificationLog,
  PlayerRecord,
  ProfileUpdateRequest,
  TeamRecord,
  TeamRosterPlayer,
} from '../types/club';
import {
  computeDashboardStats,
  exportPlayersCsv,
  formatIndianCurrency,
} from '../utils/storage';
import type { ServerDeliveryLog, WhatsAppStatusResponse } from '../lib/whatsappService';
import { AdminTeamsPanel } from '../components/AdminTeamsPanel';
import { ClubImage } from '../components/ClubImage';

interface AdminPageProps {
  players: PlayerRecord[];
  teams: TeamRecord[];
  notifications: NotificationLog[];
  serverLogs: ServerDeliveryLog[];
  whatsAppStatus: WhatsAppStatusResponse | null;
  updateRequests: ProfileUpdateRequest[];
  settings: ClubSettings;
  authUser: User | null;
  isAdminAuthed: boolean;
  dbSynced: boolean;
  initialTab?: AdminTab;
  onSignInAdmin: () => Promise<void>;
  onSignOutAdmin: () => Promise<void>;
  onRefreshWhatsAppLogs: () => Promise<void>;
  onApprovePayment: (playerId: string) => void;
  onRejectPayment: (playerId: string) => void;
  onApprovePlayer: (playerId: string) => void;
  onResolveUpdateRequest: (reqId: string) => void;
  onSaveSettings: (settings: ClubSettings) => void | Promise<void>;
  onAddTeam: (team: TeamRecord) => Promise<void>;
  onUpdateTeam: (
    teamId: string,
    updates: Partial<Omit<TeamRecord, 'id' | 'players'>>,
  ) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<void>;
  onAddRosterPlayer: (teamId: string, player: TeamRosterPlayer) => Promise<void>;
  onRemoveRosterPlayer: (teamId: string, playerId: string) => Promise<void>;
  onSeedTeamsToDb: () => Promise<void>;
}

export type AdminTab = 'payments' | 'players' | 'teams' | 'settings';

export function AdminPage({
  players,
  teams,
  notifications,
  serverLogs,
  whatsAppStatus,
  updateRequests,
  settings,
  authUser,
  isAdminAuthed,
  dbSynced,
  initialTab,
  onSignInAdmin,
  onSignOutAdmin,
  onRefreshWhatsAppLogs,
  onApprovePayment,
  onRejectPayment,
  onApprovePlayer,
  onResolveUpdateRequest,
  onSaveSettings,
  onAddTeam,
  onUpdateTeam,
  onDeleteTeam,
  onAddRosterPlayer,
  onRemoveRosterPlayer,
  onSeedTeamsToDb,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab ?? 'payments');
  const [toast, setToast] = useState<string>('');
  const [authBusy, setAuthBusy] = useState(false);
  const [inspectPlayer, setInspectPlayer] = useState<PlayerRecord | null>(null);
  const [receiptPlayer, setReceiptPlayer] = useState<PlayerRecord | null>(null);
  const [draftSettings, setDraftSettings] = useState<ClubSettings>(settings);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const stats = useMemo(() => computeDashboardStats(players), [players]);

  const orderedPlayersForPayments = useMemo(() => {
    const rank = (p: PlayerRecord) =>
      p.paymentStatus === 'PENDING VERIFICATION' ? 0 : p.paymentStatus === 'SUCCESSFUL' ? 1 : 2;
    return [...players].sort((a, b) => rank(a) - rank(b));
  }, [players]);

  const openUpdateRequests = useMemo(
    () => updateRequests.filter((r) => r.status === 'OPEN'),
    [updateRequests],
  );

  const handleExport = () => {
    exportPlayersCsv(players);
    setToast('Exported player & payment report summary as CSV.');
  };

  const handleVerifyPayment = (p: PlayerRecord) => {
    onApprovePayment(p.id);
    setToast(
      `Payment ₹${p.amount} verified for ${p.name} (UTR: ${p.utrNumber}). WhatsApp Cloud API alert triggered for ${settings.adminWhatsapp}, Email to Admin/Creator & SMS to Player.`,
    );
  };

  const handleReject = (p: PlayerRecord) => {
    onRejectPayment(p.id);
    setToast(
      `Transaction ${p.utrNumber} marked as Failed. WhatsApp failed/rejected alert triggered for ${settings.adminWhatsapp}.`,
    );
  };

  const handlePlayerApprove = (p: PlayerRecord) => {
    onApprovePlayer(p.id);
    setToast(`Player ${p.name} approved and added to Public Gallery. WhatsApp profile alert triggered.`);
  };

  const handleSaveSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = draftSettings.adminWhatsapp.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setToast('Please enter a valid Admin WhatsApp Number (10 to 15 digits, e.g. +91 9579326524).');
      return;
    }
    void onSaveSettings(draftSettings);
    setToast(
      `Settings saved. Official Admin WhatsApp notification recipient: ${draftSettings.adminWhatsapp}.`,
    );
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-8 flex flex-col gap-8">
      {/* Admin Top Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-navy-blue uppercase">
            Club Admin Control Center
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Authorised access for player approvals, ₹{TOURNAMENT_FEE} UTR payment verification, and WhatsApp/Email/SMS automation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-label text-label-sm ${
              dbSynced
                ? 'bg-success-green text-on-success-green'
                : 'bg-light-secondary-container text-light-on-secondary-container'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{dbSynced ? 'Firestore Live' : 'Local Preview'}</span>
          </span>

          {authUser ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-navy-blue bg-light-surface-container-lowest">
              <ShieldCheck
                className={`w-4 h-4 shrink-0 ${
                  isAdminAuthed ? 'text-success-green' : 'text-warning-amber'
                }`}
                aria-hidden="true"
              />
              <span className="font-label text-label-sm text-navy-blue max-w-[180px] truncate">
                {authUser.email}
              </span>
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthBusy(true);
                  try {
                    await onSignOutAdmin();
                    setToast('Signed out of Admin Google account.');
                  } catch {
                    setToast('Could not sign out. Please try again.');
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1 text-crimson-red font-label text-label-sm hover:underline cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={async () => {
                setAuthBusy(true);
                try {
                  await onSignInAdmin();
                  setToast('Signed in with Google for database sync.');
                } catch {
                  setToast('Google Sign-In was cancelled or failed.');
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm hover:bg-navy-blue transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Admin Google Sign-In</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-sm hover:bg-royal-blue transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Export to Excel</span>
          </button>
        </div>
      </section>

      {authUser && !isAdminAuthed && (
        <div
          role="alert"
          className="p-3.5 rounded-md bg-warning-amber/20 border border-warning-amber text-navy-blue font-body text-body-md"
        >
          Signed in as <strong>{authUser.email}</strong>. Cloud database writes require the authorised club admin Google account. Changes are still saved locally in this browser.
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="p-3.5 rounded-md bg-success-green text-on-success-green font-label text-label-lg flex items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BellRing className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast('')}
            className="text-on-success-green font-label text-label-sm underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 10 Requested Dashboard Statistics */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Total Players</span>
          <p className="font-headline text-headline-lg text-navy-blue tabular-nums mt-1">
            {stats.totalPlayers}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Successful Regs</span>
          <p className="font-headline text-headline-lg text-success-green tabular-nums mt-1">
            {stats.successfulRegs}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Pending Regs</span>
          <p className="font-headline text-headline-lg text-warning-amber tabular-nums mt-1">
            {stats.pendingRegs}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Successful Payments
          </span>
          <p className="font-headline text-headline-lg text-success-green tabular-nums mt-1">
            {stats.successfulPayments}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Pending Payments
          </span>
          <p className="font-headline text-headline-lg text-crimson-red tabular-nums mt-1">
            {stats.pendingPayments}
          </p>
        </div>
        <div className="bg-navy-blue text-on-navy-blue rounded-md p-4 shadow-sm">
          <span className="font-label text-label-sm text-golden-yellow">Total Revenue</span>
          <p className="font-headline text-headline-lg text-on-navy-blue tabular-nums mt-1">
            {formatIndianCurrency(stats.totalRevenue)}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Batsmen</span>
          <p className="font-headline text-headline-lg text-royal-blue tabular-nums mt-1">
            {stats.batsmen}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Bowlers</span>
          <p className="font-headline text-headline-lg text-royal-blue tabular-nums mt-1">
            {stats.bowlers}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Wicket Keepers
          </span>
          <p className="font-headline text-headline-lg text-royal-blue tabular-nums mt-1">
            {stats.wicketKeepers}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-4 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">All-Rounders</span>
          <p className="font-headline text-headline-lg text-royal-blue tabular-nums mt-1">
            {stats.allRounders}
          </p>
        </div>
      </section>

      {/* Admin Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'payments'}
          onClick={() => setActiveTab('payments')}
          className={`px-5 py-2.5 rounded-full font-label text-label-lg transition-colors cursor-pointer ${
            activeTab === 'payments'
              ? 'bg-navy-blue text-on-navy-blue'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-navy-blue hover:bg-light-surface-container-low'
          }`}
        >
          Payment Verification (UTR)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'players'}
          onClick={() => setActiveTab('players')}
          className={`px-5 py-2.5 rounded-full font-label text-label-lg transition-colors cursor-pointer ${
            activeTab === 'players'
              ? 'bg-navy-blue text-on-navy-blue'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-navy-blue hover:bg-light-surface-container-low'
          }`}
        >
          Player &amp; Aadhaar Management
          {openUpdateRequests.length > 0 && (
            <span className="ml-2 px-1.5 py-0.5 rounded-full bg-crimson-red text-on-crimson-red font-mono text-[11px] tabular-nums">
              {openUpdateRequests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'teams'}
          onClick={() => setActiveTab('teams')}
          className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-label text-label-lg transition-colors cursor-pointer ${
            activeTab === 'teams'
              ? 'bg-navy-blue text-on-navy-blue'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-navy-blue hover:bg-light-surface-container-low'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Team Management ({teams.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'settings'}
          onClick={() => setActiveTab('settings')}
          className={`px-5 py-2.5 rounded-full font-label text-label-lg transition-colors cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-navy-blue text-on-navy-blue'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-navy-blue hover:bg-light-surface-container-low'
          }`}
        >
          Notification &amp; API Settings
        </button>
      </div>

      {/* TAB 1: PAYMENT VERIFICATION */}
      {activeTab === 'payments' && (
        <section
          role="tabpanel"
          className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden"
        >
          <header className="bg-navy-blue text-on-navy-blue px-6 py-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-title-lg">Pending &amp; Verified ₹{TOURNAMENT_FEE} Transactions</h2>
            <span className="font-label text-label-sm text-golden-yellow">
              Approving triggers WhatsApp ({settings.adminWhatsapp}), Email &amp; Player SMS
            </span>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">Reg ID</th>
                  <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">Player</th>
                  <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">UTR Number</th>
                  <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">Amount</th>
                  <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">Status</th>
                  <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {orderedPlayersForPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-light-surface-container-low/50">
                    <td className="px-4 py-3 font-mono text-mono-md text-navy-blue tabular-nums whitespace-nowrap">
                      {p.regId}
                    </td>
                    <td className="px-4 py-3 font-body text-body-md font-semibold text-navy-blue whitespace-nowrap">
                      {p.name} ({p.role} • #{p.jerseyNum})
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-md text-royal-blue tabular-nums whitespace-nowrap">
                      {p.utrNumber}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-mono-md font-bold tabular-nums whitespace-nowrap ${
                        p.paymentStatus === 'PENDING VERIFICATION'
                          ? 'text-crimson-red'
                          : 'text-navy-blue'
                      }`}
                    >
                      ₹{p.amount}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full font-label text-label-sm ${
                          p.paymentStatus === 'SUCCESSFUL'
                            ? 'bg-success-green text-on-success-green'
                            : p.paymentStatus === 'FAILED'
                              ? 'bg-crimson-red text-on-crimson-red'
                              : 'bg-warning-amber text-on-warning-amber'
                        }`}
                      >
                        {p.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        {p.paymentStatus === 'PENDING VERIFICATION' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleVerifyPayment(p)}
                              className="px-3.5 py-1.5 rounded-full bg-success-green text-on-success-green font-label text-label-sm hover:opacity-90 cursor-pointer"
                            >
                              Verify &amp; Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(p)}
                              className="px-3.5 py-1.5 rounded-full bg-crimson-red text-on-crimson-red font-label text-label-sm hover:opacity-90 cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReceiptPlayer(p)}
                            className="px-3.5 py-1.5 rounded-full border border-navy-blue text-navy-blue font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                          >
                            View Receipt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: PLAYER & AADHAAR MANAGEMENT */}
      {activeTab === 'players' && (
        <div role="tabpanel" className="flex flex-col gap-6">
          <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
            <header className="bg-navy-blue text-on-navy-blue px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-title-lg">Restricted Player &amp; Aadhaar Records</h2>
              <span className="font-label text-label-sm text-golden-yellow">
                Authorised Admin View Only
              </span>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">
                      Player
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">
                      Role &amp; Jersey
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">
                      Mobile / WhatsApp
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase">
                      Aadhaar Docs
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-navy-blue uppercase text-right">
                      Approval
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {players.map((p) => (
                    <tr key={p.id} className="hover:bg-light-surface-container-low/50">
                      <td className="px-4 py-3 font-title text-title-md text-navy-blue whitespace-nowrap">
                        {p.name}
                      </td>
                      <td className="px-4 py-3 font-body text-body-md whitespace-nowrap">
                        {p.role} • {p.jerseyName} (#{p.jerseyNum}, {p.jerseySize})
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-md tabular-nums whitespace-nowrap">
                        +91 {p.mobile.replace(/(\d{5})(\d{5})/, '$1 $2')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                          {p.aadhaarStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectPlayer(p)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Inspect</span>
                          </button>
                          {p.approvalStatus === 'APPROVED' ? (
                            <span className="px-3 py-1 rounded-full bg-success-green text-on-success-green font-label text-label-sm">
                              APPROVED
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePlayerApprove(p)}
                              className="px-3.5 py-1.5 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm hover:bg-navy-blue cursor-pointer"
                            >
                              Approve Player
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {openUpdateRequests.length > 0 && (
            <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-sm overflow-hidden">
              <header className="bg-royal-blue text-on-royal-blue px-6 py-3 flex items-center justify-between">
                <h3 className="font-title text-title-md">Player Profile Update Requests</h3>
                <span className="font-label text-label-sm">{openUpdateRequests.length} Open</span>
              </header>
              <div className="divide-y divide-light-outline-variant">
                {openUpdateRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-title text-title-md text-navy-blue">
                        {req.playerName} ({req.playerId}) — {req.field}:{' '}
                        <span className="text-royal-blue">{req.requestedChange}</span>
                      </p>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {req.note || 'No additional note provided.'} • {req.createdAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onResolveUpdateRequest(req.id);
                        setToast(`Marked profile update request for ${req.playerName} as resolved.`);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-success-green text-on-success-green font-label text-label-sm cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Mark Resolved</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB: TEAM MANAGEMENT */}
      {activeTab === 'teams' && (
        <AdminTeamsPanel
          teams={teams}
          isAdminAuthed={isAdminAuthed}
          dbSynced={dbSynced}
          onAddTeam={onAddTeam}
          onUpdateTeam={onUpdateTeam}
          onDeleteTeam={onDeleteTeam}
          onAddRosterPlayer={onAddRosterPlayer}
          onRemoveRosterPlayer={onRemoveRosterPlayer}
          onSeedTeamsToDb={onSeedTeamsToDb}
          onToast={(msg) => setToast(msg)}
        />
      )}

      {/* TAB 3: NOTIFICATION & SETTINGS */}
      {activeTab === 'settings' && (
        <section role="tabpanel" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSettingsSubmit}
            className="lg:col-span-7 bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-6 shadow-sm flex flex-col gap-4"
          >
            <h2 className="font-title text-title-lg text-navy-blue border-b border-light-outline-variant pb-2">
              Notification &amp; Gateway Configuration
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-navy-blue">
                  Admin WhatsApp Number (Official)
                </span>
                <input
                  type="text"
                  value={draftSettings.adminWhatsapp}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, adminWhatsapp: e.target.value }))
                  }
                  className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md focus:border-royal-blue focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-navy-blue">
                  Admin Email Address
                </span>
                <input
                  type="email"
                  value={draftSettings.adminEmail}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, adminEmail: e.target.value }))
                  }
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-sm text-navy-blue">
                  Website Creator Email Address (Email-Only Alerts)
                </span>
                <input
                  type="email"
                  value={draftSettings.creatorEmail}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, creatorEmail: e.target.value }))
                  }
                  className="rounded border border-light-outline-variant px-3 py-2 text-body-md focus:border-royal-blue focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-sm text-navy-blue">
                  Email SMTP Host &amp; Port
                </span>
                <input
                  type="text"
                  value={draftSettings.smtpHost}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, smtpHost: e.target.value }))
                  }
                  className="rounded border border-light-outline-variant px-3 py-2 font-mono text-mono-md focus:border-royal-blue focus:outline-none"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2.5">
              <span className="font-label text-label-sm text-navy-blue">
                Automated Delivery Channels
              </span>
              <label className="flex items-center gap-2.5 font-body text-body-md text-navy-blue cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftSettings.whatsappAlertsEnabled}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      whatsappAlertsEnabled: e.target.checked,
                    }))
                  }
                  className="accent-royal-blue w-4 h-4"
                />
                <span>Send WhatsApp alert to Admin on registration &amp; payment approval</span>
              </label>
              <label className="flex items-center gap-2.5 font-body text-body-md text-navy-blue cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftSettings.emailAlertsEnabled}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      emailAlertsEnabled: e.target.checked,
                    }))
                  }
                  className="accent-royal-blue w-4 h-4"
                />
                <span>Send Email confirmation to Admin &amp; Website Creator</span>
              </label>
              <label className="flex items-center gap-2.5 font-body text-body-md text-navy-blue cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftSettings.smsAlertsEnabled}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      smsAlertsEnabled: e.target.checked,
                    }))
                  }
                  className="accent-royal-blue w-4 h-4"
                />
                <span>Send SMS confirmation to Player upon payment verification</span>
              </label>
              <label className="flex items-center gap-2.5 font-body text-body-md text-navy-blue cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftSettings.autoApproveGalleryOnPayment}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      autoApproveGalleryOnPayment: e.target.checked,
                    }))
                  }
                  className="accent-royal-blue w-4 h-4"
                />
                <span>Automatically publish player to Public Gallery after payment approval</span>
              </label>
              <label className="flex items-start gap-2.5 font-body text-body-md text-navy-blue cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={draftSettings.restrictDuplicateJerseyNumbers}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      restrictDuplicateJerseyNumbers: e.target.checked,
                    }))
                  }
                  className="accent-royal-blue w-4 h-4 mt-1 shrink-0"
                />
                <span>
                  Restrict duplicate jersey numbers during registration (0–999 allowed; unchecked allows duplicates by default)
                </span>
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-lg hover:bg-navy-blue transition-colors cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </form>

          {/* Club QR & Notification Delivery Log */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex items-center gap-4">
              <ClubImage
                src={CLUB_IMAGES.phonePeQr}
                alt="Active Club Payment QR"
                fallbackLabel="QR"
                className="w-24 h-auto rounded border border-light-outline-variant shrink-0"
              />
              <div>
                <h3 className="font-title text-title-md text-navy-blue">Club Payment QR Code</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {PAYMENT_RECIPIENT} • ₹{TOURNAMENT_FEE}
                </p>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-success-green text-on-success-green font-label text-label-sm">
                  ACTIVE
                </span>
              </div>
            </div>

            {/* Official WhatsApp Business Cloud API Status & Alert Triggers */}
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-success-green shrink-0" aria-hidden="true" />
                  <h3 className="font-title text-title-md text-navy-blue">
                    WhatsApp Business Cloud API
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                    whatsAppStatus?.configured
                      ? 'bg-success-green text-on-success-green'
                      : 'bg-warning-amber text-on-warning-amber'
                  }`}
                >
                  {whatsAppStatus?.configured ? 'CLOUD API READY' : 'AWAITING SECRETS'}
                </span>
              </div>

              <div className="text-label-sm text-light-on-surface-variant flex flex-col gap-1">
                <p>
                  Official Admin Recipient:{' '}
                  <strong className="font-mono text-navy-blue tabular-nums">
                    {whatsAppStatus?.adminWhatsapp || settings.adminWhatsapp}
                  </strong>
                </p>
                <p>
                  Mode:{' '}
                  <strong className="text-navy-blue">
                    {whatsAppStatus?.templateConfigured
                      ? 'Approved Meta Template'
                      : 'Server Text API (set template name for outside 24h window)'}
                  </strong>
                </p>
              </div>

              <div className="pt-2 border-t border-light-outline-variant">
                <span className="font-label text-label-sm text-navy-blue">
                  8 Automatic Notification Events
                </span>
                <ul className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1 text-[12px] text-light-on-surface-variant">
                  <li>1. New Player Registration</li>
                  <li>2. Successful Payment (₹{TOURNAMENT_FEE})</li>
                  <li>3. Pending Payment</li>
                  <li>4. Failed Payment</li>
                  <li>5. Payment Verification Request</li>
                  <li>6. Payment Approved</li>
                  <li>7. Payment Rejected</li>
                  <li>8. New Player Profile Created</li>
                </ul>
              </div>

              <p className="text-[11px] text-light-on-surface-variant bg-light-surface-container-low p-2.5 rounded border border-light-outline-variant">
                Configure server secrets (<code>WHATSAPP_ACCESS_TOKEN</code> and{' '}
                <code>WHATSAPP_PHONE_NUMBER_ID</code>) to dispatch live Meta WhatsApp Business
                Cloud API messages. Duplicate alerts are blocked automatically per event, registration ID, and UTR.
              </p>
            </div>

            {/* Notification Delivery Log */}
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant p-5 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-navy-blue">
                  Notification Delivery Logs
                </h3>
                {isAdminAuthed && (
                  <button
                    type="button"
                    onClick={() => void onRefreshWhatsAppLogs()}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-navy-blue text-navy-blue font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Refresh</span>
                  </button>
                )}
              </div>

              {serverLogs.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-[11px] uppercase tracking-wider text-royal-blue">
                    Server Cloud API Logs ({serverLogs.length})
                  </span>
                  <div className="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1">
                    {serverLogs.map((slog) => (
                      <div
                        key={slog.id}
                        className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-[12px] flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-navy-blue truncate">
                            {slog.eventType.replaceAll('_', ' ')} → {slog.recipient}
                          </span>
                          <span
                            className={`font-mono text-[11px] font-bold shrink-0 ${
                              slog.status === 'SENT'
                                ? 'text-success-green'
                                : slog.status === 'FAILED'
                                  ? 'text-crimson-red'
                                  : 'text-warning-amber'
                            }`}
                          >
                            {slog.status}
                          </span>
                        </div>
                        <p className="text-light-on-surface-variant whitespace-pre-line line-clamp-4">
                          {slog.messagePreview}
                        </p>
                        {slog.reason && (
                          <p className="text-[11px] text-light-on-surface-variant italic">
                            {slog.reason}
                          </p>
                        )}
                        <span className="font-mono text-[10px] text-light-on-surface-variant">
                          {slog.timestamp}
                          {slog.providerMessageId ? ` • ID: ${slog.providerMessageId}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                {notifications.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant text-label-sm flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-navy-blue truncate">
                        {log.channel}
                        {log.eventType ? ` (${log.eventType.replaceAll('_', ' ')})` : ''} →{' '}
                        {log.recipient}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          log.status === 'SENT' || log.status === 'DELIVERED'
                            ? 'text-success-green'
                            : log.status === 'FAILED'
                              ? 'text-crimson-red'
                              : 'text-warning-amber'
                        }`}
                      >
                        {log.status}
                      </span>
                    </div>
                    <p className="text-light-on-surface-variant whitespace-pre-line">
                      {log.message}
                    </p>
                    {log.reason && (
                      <p className="text-[11px] text-light-on-surface-variant italic">
                        {log.reason}
                      </p>
                    )}
                    <span className="font-mono text-[10px] text-light-on-surface-variant">
                      {log.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Inspect Private Player & Aadhaar Modal */}
      {inspectPlayer && (
        <div
          className="fixed inset-0 z-50 bg-navy-blue/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant shadow-xl max-w-lg w-full overflow-hidden max-h-[90vh] overflow-y-auto">
            <header className="bg-navy-blue text-on-navy-blue px-5 py-3.5 flex items-center justify-between sticky top-0">
              <h3 className="font-title text-title-md">
                Restricted Player Record — {inspectPlayer.name}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setInspectPlayer(null)}
                className="text-on-navy-blue hover:text-golden-yellow cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <div className="p-5 flex flex-col gap-4 text-body-md">
              <div className="flex items-center gap-4">
                <ClubImage
                  src={inspectPlayer.photo}
                  alt={inspectPlayer.name}
                  fallbackLabel={inspectPlayer.name}
                  className="w-20 h-24 rounded object-cover border-2 border-navy-blue shrink-0"
                />
                <div className="flex flex-col gap-1">
                  <p className="font-headline text-headline-md text-navy-blue uppercase">
                    {inspectPlayer.name}
                  </p>
                  <p className="font-mono text-mono-md text-royal-blue">
                    {inspectPlayer.id} • {inspectPlayer.regId} • Jersey #{inspectPlayer.jerseyNum}
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant">
                    Father: {inspectPlayer.fatherName} • {inspectPlayer.jerseyName} ({inspectPlayer.jerseySize})
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 bg-light-surface-container-low p-4 rounded border border-light-outline-variant">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Mobile</span>
                  <p className="font-mono text-mono-md text-navy-blue">+91 {inspectPlayer.mobile}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">WhatsApp</span>
                  <p className="font-mono text-mono-md text-navy-blue">+91 {inspectPlayer.whatsapp}</p>
                </div>
                <div className="col-span-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Email</span>
                  <p className="text-navy-blue break-all">{inspectPlayer.email}</p>
                </div>
                <div className="col-span-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Full Residential Address
                  </span>
                  <p className="text-navy-blue">
                    {inspectPlayer.fullAddress}, {inspectPlayer.village}, {inspectPlayer.taluka},{' '}
                    {inspectPlayer.district}, {inspectPlayer.state}
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Emergency Contact
                  </span>
                  <p className="font-mono text-mono-md text-navy-blue">
                    +91 {inspectPlayer.emergencyContact}
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    UTR / Mode
                  </span>
                  <p className="font-mono text-mono-md text-royal-blue">
                    {inspectPlayer.utrNumber} ({inspectPlayer.paymentMode})
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Aadhaar Files
                  </span>
                  <p className="font-mono text-label-sm text-navy-blue">
                    Front: {inspectPlayer.aadhaarFrontName} · Back: {inspectPlayer.aadhaarBackName}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3">
                {inspectPlayer.approvalStatus !== 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => {
                      handlePlayerApprove(inspectPlayer);
                      setInspectPlayer(null);
                    }}
                    className="px-4 py-2 rounded-full bg-royal-blue text-on-royal-blue font-label text-label-sm cursor-pointer"
                  >
                    Approve Player
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectPlayer(null)}
                  className="px-4 py-2 rounded-full border border-light-outline-variant text-navy-blue font-label text-label-sm cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Receipt Modal */}
      {receiptPlayer && (
        <div
          className="fixed inset-0 z-50 bg-navy-blue/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-light-surface-container-lowest rounded-md border-2 border-success-green shadow-xl max-w-md w-full overflow-hidden">
            <header className="bg-navy-blue text-on-navy-blue px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-title text-title-md">Payment Receipt</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setReceiptPlayer(null)}
                className="text-on-navy-blue hover:text-golden-yellow cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <div className="p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md text-navy-blue">{receiptPlayer.name}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-success-green text-on-success-green font-label text-label-sm">
                  {receiptPlayer.paymentStatus}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md">
                <span className="text-light-on-surface-variant">Reg ID:</span>
                <span className="text-navy-blue font-bold tabular-nums">{receiptPlayer.regId}</span>
                <span className="text-light-on-surface-variant">Player ID:</span>
                <span className="text-navy-blue tabular-nums">{receiptPlayer.id}</span>
                <span className="text-light-on-surface-variant">Jersey Number:</span>
                <span className="text-navy-blue font-bold tabular-nums">
                  #{receiptPlayer.jerseyNum} ({receiptPlayer.jerseySize})
                </span>
                <span className="text-light-on-surface-variant">UTR Number:</span>
                <span className="text-royal-blue font-bold tabular-nums">
                  {receiptPlayer.utrNumber}
                </span>
                <span className="text-light-on-surface-variant">Mode:</span>
                <span className="text-navy-blue">{receiptPlayer.paymentMode}</span>
                <span className="text-light-on-surface-variant">Amount:</span>
                <span className="text-crimson-red font-bold tabular-nums">
                  ₹{receiptPlayer.amount}
                </span>
                <span className="text-light-on-surface-variant">Submitted:</span>
                <span className="text-navy-blue">{receiptPlayer.submittedAt}</span>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPlayer(null)}
                className="self-end px-5 py-2 rounded-full bg-navy-blue text-on-navy-blue font-label text-label-sm cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
