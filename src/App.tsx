import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { INITIAL_TEAMS } from './data/seedData';
import {
  ADMIN_EMAIL,
  auth,
  signInWithGooglePopup,
  signOutFirebase,
  testConnection,
} from './lib/firebase';
import {
  addRosterPlayerInFirestore,
  createTeamInFirestore,
  deleteTeamInFirestore,
  fetchClubConfigOnce,
  fetchTeamRosterOnce,
  removeRosterPlayerInFirestore,
  saveClubConfigInFirestore,
  seedInitialTeamsToFirestore,
  subscribeTeamRoster,
  subscribeTeams,
  syncPublicPlayerToFirestore,
  syncRegistrationToFirestore,
  updateTeamInFirestore,
} from './lib/firestoreService';
import {
  dispatchWhatsAppAlert,
  fetchServerNotificationLogs,
  fetchWhatsAppStatus,
  updateServerWhatsAppConfig,
  type ServerDeliveryLog,
  type WhatsAppStatusResponse,
} from './lib/whatsappService';
import { AdminPage, type AdminTab } from './pages/AdminPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { RegistrationPage } from './pages/RegistrationPage';
import { TeamDetailsPage } from './pages/TeamDetailsPage';
import { TeamsPage } from './pages/TeamsPage';
import type {
  ClubSettings,
  ClubState,
  NotificationLog,
  PageRoute,
  PlayerRecord,
  ProfileUpdateRequest,
  TeamRecord,
  TeamRosterPlayer,
  WhatsAppEventType,
} from './types/club';
import {
  computeDashboardStats,
  formatNowTimestamp,
  loadClubState,
  saveClubState,
} from './utils/storage';

interface ParsedRoute {
  route: PageRoute;
  playerId?: string;
  teamId?: string;
  adminTab?: AdminTab;
}

function parseHashRoute(): ParsedRoute {
  const hash = window.location.hash.replace(/^#/, '');
  const [pathPart, queryPart] = hash.split('?');
  const params = new URLSearchParams(queryPart || '');
  const playerId = params.get('player') || undefined;
  const tabParam = params.get('tab');
  const adminTab: AdminTab | undefined =
    tabParam === 'payments' ||
    tabParam === 'players' ||
    tabParam === 'teams' ||
    tabParam === 'settings'
      ? tabParam
      : undefined;

  if (pathPart === '/register') return { route: 'register' };
  if (pathPart === '/gallery') return { route: 'gallery', playerId };
  if (pathPart === '/teams') return { route: 'teams' };
  if (pathPart.startsWith('/teams/')) {
    const teamId = decodeURIComponent(pathPart.slice('/teams/'.length));
    if (teamId) return { route: 'team-detail', teamId };
    return { route: 'teams' };
  }
  if (pathPart === '/admin') return { route: 'admin', adminTab };
  return { route: 'home' };
}

export default function App() {
  const initialRoute = useMemo(() => parseHashRoute(), []);
  const [clubState, setClubState] = useState<ClubState>(() => loadClubState());
  const clubStateRef = useRef(clubState);
  clubStateRef.current = clubState;

  const [route, setRoute] = useState<PageRoute>(initialRoute.route);
  const [selectedGalleryPlayerId, setSelectedGalleryPlayerId] = useState<string | undefined>(
    initialRoute.playerId,
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string | undefined>(initialRoute.teamId);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab | undefined>(
    initialRoute.adminTab,
  );
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [dbSynced, setDbSynced] = useState(false);
  const [whatsAppStatus, setWhatsAppStatus] = useState<WhatsAppStatusResponse | null>(null);
  const [serverLogs, setServerLogs] = useState<ServerDeliveryLog[]>([]);

  const isAdminAuthed = Boolean(
    authUser && authUser.emailVerified && authUser.email === ADMIN_EMAIL,
  );

  // Persist local cache
  useEffect(() => {
    saveClubState(clubState);
  }, [clubState]);

  // Verify connectivity & track Google Auth session
  useEffect(() => {
    void testConnection();
    void fetchWhatsAppStatus().then((st) => {
      if (st) setWhatsAppStatus(st);
    });
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return () => unsubAuth();
  }, []);

  const refreshServerLogs = useCallback(async () => {
    const [st, logs] = await Promise.all([
      fetchWhatsAppStatus(),
      fetchServerNotificationLogs(),
    ]);
    if (st) setWhatsAppStatus(st);
    setServerLogs(logs);
  }, []);

  useEffect(() => {
    if (isAdminAuthed) {
      void refreshServerLogs();
    } else {
      setServerLogs([]);
    }
  }, [isAdminAuthed, refreshServerLogs]);

  // Helper to dispatch official WhatsApp Business Cloud API alerts and record log
  const triggerWhatsAppEvents = useCallback(
    async (events: WhatsAppEventType[], player: PlayerRecord, timestamp?: string) => {
      const currentSettings = clubStateRef.current.settings;
      if (!currentSettings.whatsappAlertsEnabled) return;

      const results = await Promise.all(
        events.map((evt) =>
          dispatchWhatsAppAlert(evt, player, currentSettings.adminWhatsapp, timestamp),
        ),
      );
      setClubState((prev) => ({
        ...prev,
        notifications: [...results, ...prev.notifications],
      }));
      if (auth.currentUser?.emailVerified && auth.currentUser.email === ADMIN_EMAIL) {
        void refreshServerLogs();
      } else {
        void fetchWhatsAppStatus().then((st) => {
          if (st) setWhatsAppStatus(st);
        });
      }
    },
    [refreshServerLogs],
  );

  // Load shared club config (e.g. duplicate jersey rule) from Firestore
  useEffect(() => {
    let active = true;
    void fetchClubConfigOnce().then((cfg) => {
      if (!active || !cfg) return;
      setClubState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          restrictDuplicateJerseyNumbers: cfg.restrictDuplicateJerseyNumbers,
        },
      }));
    });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to participating teams in Firestore
  useEffect(() => {
    const unsub = subscribeTeams(
      (remoteTeams) => {
        if (remoteTeams.length === 0) {
          setDbSynced(false);
          return;
        }
        setDbSynced(true);
        setClubState((prev) => {
          const prevMap = new Map(prev.teams.map((t) => [t.id, t]));
          const merged = remoteTeams.map((rt) => ({
            ...rt,
            players: prevMap.get(rt.id)?.players ?? [],
          }));
          return { ...prev, teams: merged };
        });

        void Promise.all(
          remoteTeams.map(async (rt) => {
            try {
              const roster = await fetchTeamRosterOnce(rt.id);
              return { id: rt.id, roster };
            } catch {
              return { id: rt.id, roster: null };
            }
          }),
        ).then((results) => {
          setClubState((prev) => ({
            ...prev,
            teams: prev.teams.map((team) => {
              const hit = results.find((r) => r.id === team.id);
              if (hit && hit.roster) {
                return { ...team, players: hit.roster };
              }
              return team;
            }),
          }));
        });
      },
      () => {
        setDbSynced(false);
      },
    );
    return () => unsub();
  }, []);

  // Live roster subscription for active Team Details page when Firestore is live
  useEffect(() => {
    if (!dbSynced || route !== 'team-detail' || !selectedTeamId) return;
    const unsub = subscribeTeamRoster(
      selectedTeamId,
      (roster) => {
        setClubState((prev) => ({
          ...prev,
          teams: prev.teams.map((t) =>
            t.id === selectedTeamId ? { ...t, players: roster } : t,
          ),
        }));
      },
      () => {
        // Keep current roster state on transient read error
      },
    );
    return () => unsub();
  }, [dbSynced, route, selectedTeamId]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      if (parsed.playerId) setSelectedGalleryPlayerId(parsed.playerId);
      if (parsed.teamId) setSelectedTeamId(parsed.teamId);
      if (parsed.adminTab) setAdminInitialTab(parsed.adminTab);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback(
    (
      nextRoute: PageRoute,
      options?: { sectionId?: string; playerId?: string; teamId?: string; adminTab?: string },
    ) => {
      setRoute(nextRoute);
      if (options?.playerId) setSelectedGalleryPlayerId(options.playerId);
      if (options?.teamId) setSelectedTeamId(options.teamId);
      if (
        options?.adminTab === 'payments' ||
        options?.adminTab === 'players' ||
        options?.adminTab === 'teams' ||
        options?.adminTab === 'settings'
      ) {
        setAdminInitialTab(options.adminTab);
      }

      let targetHash = '#/';
      if (nextRoute === 'home') {
        targetHash = '#/';
      } else if (nextRoute === 'gallery' && options?.playerId) {
        targetHash = `#/gallery?player=${encodeURIComponent(options.playerId)}`;
      } else if (nextRoute === 'team-detail' && options?.teamId) {
        targetHash = `#/teams/${encodeURIComponent(options.teamId)}`;
      } else if (nextRoute === 'admin' && options?.adminTab) {
        targetHash = `#/admin?tab=${encodeURIComponent(options.adminTab)}`;
      } else {
        targetHash = `#/${nextRoute}`;
      }

      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }

      if (options?.sectionId) {
        window.setTimeout(() => {
          const el = document.getElementById(options.sectionId!);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [],
  );

  const stats = useMemo(() => computeDashboardStats(clubState.players), [clubState.players]);
  const pendingCount = useMemo(
    () =>
      clubState.players.filter(
        (p) => p.paymentStatus === 'PENDING VERIFICATION' || p.approvalStatus === 'PENDING',
      ).length,
    [clubState.players],
  );

  const activeDetailTeam = useMemo(
    () => clubState.teams.find((t) => t.id === selectedTeamId),
    [clubState.teams, selectedTeamId],
  );

  const handleSignInAdmin = useCallback(async () => {
    await signInWithGooglePopup();
  }, []);

  const handleSignOutAdmin = useCallback(async () => {
    await signOutFirebase();
  }, []);

  const handleNewRegistration = useCallback(
    (newPlayer: PlayerRecord) => {
      const ts = formatNowTimestamp();
      setClubState((prev) => {
        const newLogs: NotificationLog[] = [];
        if (prev.settings.emailAlertsEnabled) {
          newLogs.push({
            id: `n-${Date.now()}-email`,
            channel: 'Email',
            recipient: 'Creator & Admin',
            status: 'DELIVERED',
            message: `New Payment Verification Request: ${newPlayer.name} (#${newPlayer.jerseyNum} • ${newPlayer.regId} • ₹${newPlayer.amount})`,
            timestamp: ts,
          });
        }
        return {
          ...prev,
          players: [newPlayer, ...prev.players],
          notifications: [...newLogs, ...prev.notifications],
        };
      });

      if (auth.currentUser?.emailVerified) {
        void syncRegistrationToFirestore(newPlayer).catch(() => {});
      }

      // Trigger automatic WhatsApp Business Cloud API alerts for registration events
      const events: WhatsAppEventType[] = ['NEW_REGISTRATION'];
      if (newPlayer.paymentStatus === 'PENDING VERIFICATION') {
        events.push('PAYMENT_PENDING');
      }
      if (newPlayer.utrNumber) {
        events.push('PAYMENT_VERIFICATION_REQUEST');
      }
      void triggerWhatsAppEvents(events, newPlayer, ts);
    },
    [triggerWhatsAppEvents],
  );

  const handleApprovePayment = useCallback(
    (playerId: string) => {
      const prevState = clubStateRef.current;
      const target = prevState.players.find((p) => p.id === playerId);
      if (!target) return;

      const wasApproved = target.approvalStatus === 'APPROVED';
      const updatedPlayer: PlayerRecord = {
        ...target,
        paymentStatus: 'SUCCESSFUL',
        aadhaarStatus:
          target.aadhaarStatus === 'Front & Back Uploaded'
            ? 'Front & Back Verified'
            : target.aadhaarStatus,
        approvalStatus: prevState.settings.autoApproveGalleryOnPayment
          ? 'APPROVED'
          : target.approvalStatus,
      };
      const ts = formatNowTimestamp();

      setClubState((prev) => {
        const newLogs: NotificationLog[] = [];
        if (prev.settings.emailAlertsEnabled) {
          newLogs.push({
            id: `n-${Date.now()}-em`,
            channel: 'Email',
            recipient: 'Creator & Admin',
            status: 'DELIVERED',
            message: `Payment Approved: ${updatedPlayer.name} (UTR: ${updatedPlayer.utrNumber})`,
            timestamp: ts,
          });
        }
        if (prev.settings.smsAlertsEnabled) {
          newLogs.push({
            id: `n-${Date.now()}-sms`,
            channel: 'SMS',
            recipient: `+91 ${updatedPlayer.mobile}`,
            status: 'DELIVERED',
            message: `MMCC Registration Confirmed for ${updatedPlayer.name} (${updatedPlayer.id} • #${updatedPlayer.jerseyNum})`,
            timestamp: ts,
          });
        }
        return {
          ...prev,
          players: prev.players.map((p) => (p.id === playerId ? updatedPlayer : p)),
          notifications: [...newLogs, ...prev.notifications],
        };
      });

      if (isAdminAuthed && updatedPlayer.approvalStatus === 'APPROVED') {
        void syncPublicPlayerToFirestore(updatedPlayer).catch(() => {});
      }

      // Verified payment alerts: exact Payment Success Alert + Payment Approved (+ Profile Created if auto-approved)
      const events: WhatsAppEventType[] = ['PAYMENT_SUCCESSFUL', 'PAYMENT_APPROVED'];
      if (!wasApproved && updatedPlayer.approvalStatus === 'APPROVED') {
        events.push('NEW_PROFILE_CREATED');
      }
      void triggerWhatsAppEvents(events, updatedPlayer, ts);
    },
    [isAdminAuthed, triggerWhatsAppEvents],
  );

  const handleRejectPayment = useCallback(
    (playerId: string) => {
      const target = clubStateRef.current.players.find((p) => p.id === playerId);
      if (!target) return;
      const updatedPlayer: PlayerRecord = { ...target, paymentStatus: 'FAILED' };
      const ts = formatNowTimestamp();

      setClubState((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === playerId ? updatedPlayer : p)),
        notifications: [
          {
            id: `n-${Date.now()}-rej`,
            channel: 'SMS',
            recipient: `+91 ${target.mobile}`,
            status: 'DELIVERED',
            message: `UTR ${target.utrNumber} could not be verified. Contact ${prev.settings.adminWhatsapp}.`,
            timestamp: ts,
          },
          ...prev.notifications,
        ],
      }));

      void triggerWhatsAppEvents(['PAYMENT_FAILED', 'PAYMENT_REJECTED'], updatedPlayer, ts);
    },
    [triggerWhatsAppEvents],
  );

  const handleApprovePlayer = useCallback(
    (playerId: string) => {
      const target = clubStateRef.current.players.find((p) => p.id === playerId);
      if (!target) return;
      const updatedPlayer: PlayerRecord = {
        ...target,
        approvalStatus: 'APPROVED',
        aadhaarStatus:
          target.aadhaarStatus === 'Front & Back Uploaded'
            ? 'Front & Back Verified'
            : target.aadhaarStatus,
      };
      const ts = formatNowTimestamp();

      setClubState((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === playerId ? updatedPlayer : p)),
      }));

      if (isAdminAuthed) {
        void syncPublicPlayerToFirestore(updatedPlayer).catch(() => {});
      }

      void triggerWhatsAppEvents(['NEW_PROFILE_CREATED'], updatedPlayer, ts);
    },
    [isAdminAuthed, triggerWhatsAppEvents],
  );

  const handleSubmitUpdateRequest = useCallback((req: ProfileUpdateRequest) => {
    setClubState((prev) => ({
      ...prev,
      updateRequests: [req, ...prev.updateRequests],
      notifications: [
        {
          id: `n-${Date.now()}-upd`,
          channel: 'Email',
          recipient: prev.settings.adminEmail,
          status: 'DELIVERED',
          message: `Profile Update Request: ${req.playerName} requested ${req.field} → ${req.requestedChange}`,
          timestamp: req.createdAt,
        },
        ...prev.notifications,
      ],
    }));
  }, []);

  const handleResolveUpdateRequest = useCallback((reqId: string) => {
    setClubState((prev) => ({
      ...prev,
      updateRequests: prev.updateRequests.map((r) =>
        r.id === reqId ? { ...r, status: 'RESOLVED' as const } : r,
      ),
    }));
  }, []);

  const handleSaveSettings = useCallback(
    async (nextSettings: ClubSettings) => {
      setClubState((prev) => ({
        ...prev,
        settings: nextSettings,
      }));
      if (isAdminAuthed) {
        void saveClubConfigInFirestore(nextSettings.restrictDuplicateJerseyNumbers).catch(
          () => {},
        );
        const result = await updateServerWhatsAppConfig(
          nextSettings.adminWhatsapp,
          nextSettings.whatsappAlertsEnabled,
        );
        if (result.ok) {
          void fetchWhatsAppStatus().then((st) => {
            if (st) setWhatsAppStatus(st);
          });
        }
      }
    },
    [isAdminAuthed],
  );

  const handleAddTeam = useCallback(
    async (team: TeamRecord) => {
      setClubState((prev) => ({
        ...prev,
        teams: [...prev.teams, team],
      }));
      if (isAdminAuthed) {
        await createTeamInFirestore(team);
        setDbSynced(true);
      }
    },
    [isAdminAuthed],
  );

  const handleUpdateTeam = useCallback(
    async (teamId: string, updates: Partial<Omit<TeamRecord, 'id' | 'players'>>) => {
      setClubState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) => (t.id === teamId ? { ...t, ...updates } : t)),
      }));
      if (isAdminAuthed && dbSynced) {
        await updateTeamInFirestore(teamId, updates);
      }
    },
    [isAdminAuthed, dbSynced],
  );

  const handleDeleteTeam = useCallback(
    async (teamId: string) => {
      setClubState((prev) => ({
        ...prev,
        teams: prev.teams.filter((t) => t.id !== teamId),
      }));
      if (isAdminAuthed && dbSynced) {
        await deleteTeamInFirestore(teamId);
      }
    },
    [isAdminAuthed, dbSynced],
  );

  const handleAddRosterPlayer = useCallback(
    async (teamId: string, player: TeamRosterPlayer) => {
      setClubState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) =>
          t.id === teamId ? { ...t, players: [...t.players, player] } : t,
        ),
      }));
      if (isAdminAuthed && dbSynced) {
        await addRosterPlayerInFirestore(teamId, player);
      }
    },
    [isAdminAuthed, dbSynced],
  );

  const handleRemoveRosterPlayer = useCallback(
    async (teamId: string, playerId: string) => {
      setClubState((prev) => ({
        ...prev,
        teams: prev.teams.map((t) =>
          t.id === teamId
            ? { ...t, players: t.players.filter((rp) => rp.id !== playerId) }
            : t,
        ),
      }));
      if (isAdminAuthed && dbSynced) {
        await removeRosterPlayerInFirestore(teamId, playerId);
      }
    },
    [isAdminAuthed, dbSynced],
  );

  const handleSeedTeamsToDb = useCallback(async () => {
    const source = clubState.teams.length > 0 ? clubState.teams : INITIAL_TEAMS;
    await seedInitialTeamsToFirestore(source);
    await saveClubConfigInFirestore(clubState.settings.restrictDuplicateJerseyNumbers);
    setDbSynced(true);
  }, [clubState.teams, clubState.settings.restrictDuplicateJerseyNumbers]);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <Header activeRoute={route} onNavigate={navigate} pendingCount={pendingCount} />

      {route === 'home' && (
        <HomePage
          players={clubState.players}
          teams={clubState.teams}
          totalRegisteredCount={stats.totalPlayers}
          onNavigate={navigate}
        />
      )}

      {route === 'teams' && (
        <TeamsPage
          teams={clubState.teams}
          onSelectTeam={(teamId) => navigate('team-detail', { teamId })}
          onGoToAdminTeams={() => navigate('admin', { adminTab: 'teams' })}
        />
      )}

      {route === 'team-detail' && (
        <TeamDetailsPage
          team={activeDetailTeam}
          onBack={() => navigate('teams')}
          onManageInAdmin={() => navigate('admin', { adminTab: 'teams' })}
        />
      )}

      {route === 'register' && (
        <RegistrationPage
          existingPlayers={clubState.players}
          restrictDuplicateJerseyNumbers={clubState.settings.restrictDuplicateJerseyNumbers}
          onSubmitRegistration={handleNewRegistration}
          onNavigate={navigate}
        />
      )}

      {route === 'gallery' && (
        <GalleryPage
          players={clubState.players}
          initialSelectedPlayerId={selectedGalleryPlayerId}
          onSubmitUpdateRequest={handleSubmitUpdateRequest}
        />
      )}

      {route === 'admin' && (
        <AdminPage
          players={clubState.players}
          teams={clubState.teams}
          notifications={clubState.notifications}
          serverLogs={serverLogs}
          whatsAppStatus={whatsAppStatus}
          updateRequests={clubState.updateRequests}
          settings={clubState.settings}
          authUser={authUser}
          isAdminAuthed={isAdminAuthed}
          dbSynced={dbSynced}
          initialTab={adminInitialTab}
          onSignInAdmin={handleSignInAdmin}
          onSignOutAdmin={handleSignOutAdmin}
          onRefreshWhatsAppLogs={refreshServerLogs}
          onApprovePayment={handleApprovePayment}
          onRejectPayment={handleRejectPayment}
          onApprovePlayer={handleApprovePlayer}
          onResolveUpdateRequest={handleResolveUpdateRequest}
          onSaveSettings={handleSaveSettings}
          onAddTeam={handleAddTeam}
          onUpdateTeam={handleUpdateTeam}
          onDeleteTeam={handleDeleteTeam}
          onAddRosterPlayer={handleAddRosterPlayer}
          onRemoveRosterPlayer={handleRemoveRosterPlayer}
          onSeedTeamsToDb={handleSeedTeamsToDb}
        />
      )}

      <Footer variant={route} onNavigate={navigate} />
    </div>
  );
}
