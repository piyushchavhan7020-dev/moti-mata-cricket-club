import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { TOURNAMENT_FEE } from '../data/seedData';
import type { PlayerRecord, TeamRecord, TeamRosterPlayer } from '../types/club';
import { JERSEY_NUMBER_REGEX } from '../utils/storage';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

const TEAMS_COL = 'teams';
const CLUB_CONFIG_DOC = 'clubConfig/settings';
const PUBLIC_PLAYERS_COL = 'publicPlayers';
const REGISTRATIONS_COL = 'registrations';

/**
 * Subscribe to all participating teams sorted by sortOrder.
 * Each team's roster subcollection is fetched when needed (one-time) or on detail view
 * to keep real-time update unit consumption low.
 */
export function subscribeTeams(
  onData: (teams: TeamRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, TEAMS_COL),
    where('sortOrder', '>=', 0),
    orderBy('sortOrder', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    async (snapshot) => {
      try {
        const list: TeamRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            shortCode: String(data.shortCode ?? 'MCL'),
            ownerName: String(data.ownerName ?? ''),
            captainName: String(data.captainName ?? ''),
            viceCaptainName: String(data.viceCaptainName ?? ''),
            accentKey: (data.accentKey ?? 'royal') as TeamRecord['accentKey'],
            tagline: String(data.tagline ?? ''),
            logoDataUrl: data.logoDataUrl ? String(data.logoDataUrl) : undefined,
            jerseyDataUrl: data.jerseyDataUrl ? String(data.jerseyDataUrl) : undefined,
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
            players: [],
          };
        });
        onData(list);
      } catch (err) {
        onError?.(err);
      }
    },
    (error) => {
      onError?.(error);
      try {
        handleFirestoreError(error, OperationType.LIST, TEAMS_COL);
      } catch {
        // Error logged via handleFirestoreError; caller handles fallback gracefully
      }
    },
  );
}

/** Subscribe to a single team's roster subcollection (0-999 jersey numbers). */
export function subscribeTeamRoster(
  teamId: string,
  onData: (players: TeamRosterPlayer[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = `${TEAMS_COL}/${teamId}/roster`;
  const q = query(
    collection(db, TEAMS_COL, teamId, 'roster'),
    where('jerseyNum', '>=', ''),
    limit(60),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const players: TeamRosterPlayer[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          jerseyNum: String(data.jerseyNum ?? '0'),
          role: (data.role ?? 'All-Rounder') as TeamRosterPlayer['role'],
        };
      });
      players.sort(
        (a, b) => Number.parseInt(a.jerseyNum, 10) - Number.parseInt(b.jerseyNum, 10),
      );
      onData(players);
    },
    (error) => {
      onError?.(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    },
  );
}

export async function fetchTeamRosterOnce(teamId: string): Promise<TeamRosterPlayer[]> {
  const path = `${TEAMS_COL}/${teamId}/roster`;
  try {
    const q = query(
      collection(db, TEAMS_COL, teamId, 'roster'),
      where('jerseyNum', '>=', ''),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          jerseyNum: String(data.jerseyNum ?? '0'),
          role: (data.role ?? 'All-Rounder') as TeamRosterPlayer['role'],
        };
      })
      .sort((a, b) => Number.parseInt(a.jerseyNum, 10) - Number.parseInt(b.jerseyNum, 10));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedInitialTeamsToFirestore(teams: TeamRecord[]): Promise<void> {
  const path = TEAMS_COL;
  try {
    const batch = writeBatch(db);
    for (const team of teams.slice(0, 10)) {
      const teamRef = doc(db, TEAMS_COL, team.id);
      const payload: Record<string, unknown> = {
        name: team.name.slice(0, 80),
        shortCode: team.shortCode.replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'MCL',
        ownerName: team.ownerName.slice(0, 80),
        captainName: (team.captainName ?? '').slice(0, 80),
        viceCaptainName: (team.viceCaptainName ?? '').slice(0, 80),
        accentKey: team.accentKey,
        tagline: (team.tagline ?? '').slice(0, 140),
        sortOrder: team.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (team.logoDataUrl) payload.logoDataUrl = team.logoDataUrl.slice(0, 300000);
      if (team.jerseyDataUrl) payload.jerseyDataUrl = team.jerseyDataUrl.slice(0, 300000);
      batch.set(teamRef, payload);

      for (const rp of team.players.slice(0, 15)) {
        if (!JERSEY_NUMBER_REGEX.test(rp.jerseyNum)) continue;
        const rRef = doc(db, TEAMS_COL, team.id, 'roster', rp.id);
        batch.set(rRef, {
          name: rp.name.slice(0, 80),
          jerseyNum: rp.jerseyNum,
          role: rp.role,
          createdAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createTeamInFirestore(team: TeamRecord): Promise<void> {
  const path = `${TEAMS_COL}/${team.id}`;
  try {
    const payload: Record<string, unknown> = {
      name: team.name.trim().slice(0, 80),
      shortCode: team.shortCode.replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'MCL',
      ownerName: team.ownerName.trim().slice(0, 80),
      captainName: (team.captainName ?? '').trim().slice(0, 80),
      viceCaptainName: (team.viceCaptainName ?? '').trim().slice(0, 80),
      accentKey: team.accentKey,
      tagline: (team.tagline ?? '').trim().slice(0, 140),
      sortOrder: team.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (team.logoDataUrl) payload.logoDataUrl = team.logoDataUrl.slice(0, 300000);
    if (team.jerseyDataUrl) payload.jerseyDataUrl = team.jerseyDataUrl.slice(0, 300000);
    await setDoc(doc(db, TEAMS_COL, team.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeamInFirestore(
  teamId: string,
  updates: Partial<Omit<TeamRecord, 'id' | 'players'>>,
): Promise<void> {
  const path = `${TEAMS_COL}/${teamId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
    if (updates.shortCode !== undefined) {
      payload.shortCode = updates.shortCode.replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'MCL';
    }
    if (updates.ownerName !== undefined) {
      payload.ownerName = updates.ownerName.trim().slice(0, 80);
    }
    if (updates.captainName !== undefined) {
      payload.captainName = updates.captainName.trim().slice(0, 80);
    }
    if (updates.viceCaptainName !== undefined) {
      payload.viceCaptainName = updates.viceCaptainName.trim().slice(0, 80);
    }
    if (updates.accentKey !== undefined) payload.accentKey = updates.accentKey;
    if (updates.tagline !== undefined) payload.tagline = updates.tagline.trim().slice(0, 140);
    if (updates.sortOrder !== undefined) payload.sortOrder = updates.sortOrder;
    if (updates.logoDataUrl !== undefined) {
      payload.logoDataUrl = (updates.logoDataUrl ?? '').slice(0, 300000);
    }
    if (updates.jerseyDataUrl !== undefined) {
      payload.jerseyDataUrl = (updates.jerseyDataUrl ?? '').slice(0, 300000);
    }
    await updateDoc(doc(db, TEAMS_COL, teamId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamInFirestore(teamId: string): Promise<void> {
  const path = `${TEAMS_COL}/${teamId}`;
  try {
    const rosterSnap = await getDocs(
      query(collection(db, TEAMS_COL, teamId, 'roster'), limit(60)),
    );
    const batch = writeBatch(db);
    rosterSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, TEAMS_COL, teamId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addRosterPlayerInFirestore(
  teamId: string,
  player: TeamRosterPlayer,
): Promise<void> {
  if (!JERSEY_NUMBER_REGEX.test(player.jerseyNum)) {
    throw new Error('Jersey number must be 1 to 3 digits (0–999).');
  }
  const path = `${TEAMS_COL}/${teamId}/roster/${player.id}`;
  try {
    await setDoc(doc(db, TEAMS_COL, teamId, 'roster', player.id), {
      name: player.name.trim().slice(0, 80),
      jerseyNum: player.jerseyNum.trim(),
      role: player.role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeRosterPlayerInFirestore(
  teamId: string,
  playerId: string,
): Promise<void> {
  const path = `${TEAMS_COL}/${teamId}/roster/${playerId}`;
  try {
    await deleteDoc(doc(db, TEAMS_COL, teamId, 'roster', playerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchClubConfigOnce(): Promise<{
  restrictDuplicateJerseyNumbers: boolean;
  registrationFee: number;
} | null> {
  try {
    const snap = await getDoc(doc(db, 'clubConfig', 'settings'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      restrictDuplicateJerseyNumbers: Boolean(data.restrictDuplicateJerseyNumbers),
      registrationFee: typeof data.registrationFee === 'number' ? data.registrationFee : TOURNAMENT_FEE,
    };
  } catch {
    return null;
  }
}

export async function saveClubConfigInFirestore(
  restrictDuplicateJerseyNumbers: boolean,
  registrationFee = TOURNAMENT_FEE,
): Promise<void> {
  try {
    await setDoc(doc(db, 'clubConfig', 'settings'), {
      restrictDuplicateJerseyNumbers,
      registrationFee,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CLUB_CONFIG_DOC);
  }
}

/**
 * Syncs a newly registered player into Firestore when a verified user is signed in.
 * Enforces the 0–999 jerseyNum rule identically to firestore.rules.
 */
export async function syncRegistrationToFirestore(player: PlayerRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  if (!JERSEY_NUMBER_REGEX.test(player.jerseyNum)) {
    throw new Error('Jersey number must be 1 to 3 digits (0–999).');
  }
  const path = `${REGISTRATIONS_COL}/${player.regId}`;
  try {
    await setDoc(doc(db, REGISTRATIONS_COL, player.regId), {
      ownerUid: uid,
      regId: player.regId,
      name: player.name.trim().slice(0, 80),
      role: player.role,
      jerseyName: player.jerseyName.trim().slice(0, 24),
      jerseyNum: player.jerseyNum.trim(),
      jerseySize: player.jerseySize,
      mobile: player.mobile.replace(/\D/g, '').slice(0, 15),
      email: player.email.trim().slice(0, 120),
      village: player.village.trim().slice(0, 80),
      utrNumber: player.utrNumber.replace(/[^A-Za-z0-9]/g, '').slice(0, 40),
      paymentMode: player.paymentMode.slice(0, 40),
      amount: player.amount,
      paymentStatus: player.paymentStatus,
      approvalStatus: player.approvalStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncPublicPlayerToFirestore(player: PlayerRecord): Promise<void> {
  if (!JERSEY_NUMBER_REGEX.test(player.jerseyNum)) return;
  const path = `${PUBLIC_PLAYERS_COL}/${player.id}`;
  try {
    const payload: Record<string, unknown> = {
      regId: player.regId,
      name: player.name.trim().slice(0, 80),
      role: player.role,
      jerseyName: player.jerseyName.trim().slice(0, 24),
      jerseyNum: player.jerseyNum.trim(),
      jerseySize: player.jerseySize,
      experience: player.experience.slice(0, 32),
      battingStyle: player.battingStyle.slice(0, 32),
      bowlingStyle: player.bowlingStyle.slice(0, 32),
      village: player.village.slice(0, 64),
      dob: player.dob.slice(0, 20),
      approvalStatus: player.approvalStatus,
      paymentStatus: player.paymentStatus,
      updatedAt: serverTimestamp(),
    };
    if (player.photo && player.photo.length <= 300000) {
      payload.photo = player.photo;
    }
    await setDoc(doc(db, PUBLIC_PLAYERS_COL, player.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
