import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AttendanceRecord,
  CommunityMember,
  ConnectionRelation,
  FIELD_LIMITS,
  FavoriteSong,
  FollowRelation,
  Routine,
  SCHEDULE_OPTIONS,
  ScheduleSlot,
  SocialNetworkType,
  UserProfile,
  WorkoutLog,
} from '../types/gym';
import { createStarterRoutines } from '../data/seedData';
import {
  buildConnectionId,
  buildFollowId,
  canonicalPairIds,
  deriveScheduleSlot,
  formatFavoriteSongLabel,
  isValidTimeHHMM,
  sanitizeSocialHandle,
  sanitizeText,
} from '../utils/gymLogic';
import { db, handleFirestoreError, OperationType } from './firebase';

const LEGACY_LOCAL_STORAGE_KEY = 'majanayim_sport_state_v1';
const LOCAL_STORAGE_KEY = 'majanayim_sport_state_v2';

export interface LocalGymState {
  profile: UserProfile | null;
  routines: Routine[];
  workouts: WorkoutLog[];
  attendance: AttendanceRecord[];
  follows: FollowRelation[];
  connections: ConnectionRelation[];
}

function defaultTimesForSlot(slot: ScheduleSlot): { arrivalTime: string; departureTime: string } {
  const found = SCHEDULE_OPTIONS.find((o) => o.value === slot) ?? SCHEDULE_OPTIONS[0];
  return { arrivalTime: found.defaultArrival, departureTime: found.defaultDeparture };
}

function normalizeFavoriteSong(raw: unknown): FavoriteSong | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = sanitizeText(String(obj.title ?? ''), FIELD_LIMITS.MAX_SONG_TITLE_LEN);
  const artist = sanitizeText(String(obj.artist ?? ''), FIELD_LIMITS.MAX_SONG_ARTIST_LEN);
  if (!title && !artist) return null;
  const artworkRaw = sanitizeText(String(obj.artworkUrl ?? ''), FIELD_LIMITS.MAX_SONG_ARTWORK_LEN);
  const previewRaw = sanitizeText(String(obj.previewUrl ?? ''), FIELD_LIMITS.MAX_SONG_PREVIEW_LEN);
  const sourceVal =
    obj.source === 'spotify' || obj.source === 'itunes' || obj.source === 'manual'
      ? obj.source
      : 'manual';
  const result: FavoriteSong = {
    title,
    artist,
    source: sourceVal,
  };
  if (artworkRaw.startsWith('https://')) {
    result.artworkUrl = artworkRaw;
  }
  if (previewRaw.startsWith('https://')) {
    result.previewUrl = previewRaw;
  }
  return result;
}

export function normalizeUserProfile(raw: Partial<UserProfile>): UserProfile | null {
  if (!raw || !raw.uid || !raw.name) return null;
  const fallbackSchedule: ScheduleSlot =
    raw.schedule && SCHEDULE_OPTIONS.some((o) => o.value === raw.schedule)
      ? raw.schedule
      : 'Mañana';
  const defaults = defaultTimesForSlot(fallbackSchedule);
  const arrivalTime =
    raw.arrivalTime && isValidTimeHHMM(raw.arrivalTime)
      ? raw.arrivalTime
      : defaults.arrivalTime;
  const departureTime =
    raw.departureTime && isValidTimeHHMM(raw.departureTime)
      ? raw.departureTime
      : defaults.departureTime;
  const schedule = isValidTimeHHMM(arrivalTime)
    ? deriveScheduleSlot(arrivalTime)
    : fallbackSchedule;

  const legacyIg = String(raw.instagram ?? '').trim();
  const socialNetwork: SocialNetworkType =
    raw.socialNetwork === 'instagram' || raw.socialNetwork === 'facebook'
      ? raw.socialNetwork
      : legacyIg
        ? 'instagram'
        : '';
  const socialHandle = socialNetwork
    ? sanitizeSocialHandle(socialNetwork, String(raw.socialHandle ?? legacyIg))
    : '';

  const favoriteSong = normalizeFavoriteSong(raw.favoriteSong);
  const favoriteMusic = formatFavoriteSongLabel(
    favoriteSong,
    sanitizeText(String(raw.favoriteMusic ?? ''), FIELD_LIMITS.MAX_MUSIC_LEN),
  );

  return {
    uid: String(raw.uid),
    name: sanitizeText(String(raw.name), FIELD_LIMITS.MAX_NAME_LEN),
    age: Number(raw.age ?? 25),
    photoUrl: sanitizeText(String(raw.photoUrl ?? ''), FIELD_LIMITS.MAX_PHOTO_LEN),
    whatsapp: sanitizeText(String(raw.whatsapp ?? ''), FIELD_LIMITS.MAX_WHATSAPP_LEN),
    instagram: socialNetwork === 'instagram' ? socialHandle : '',
    socialNetwork,
    socialHandle,
    schedule,
    arrivalTime,
    departureTime,
    trainingDays:
      Array.isArray(raw.trainingDays) && raw.trainingDays.length > 0
        ? raw.trainingDays
        : ['Lun', 'Mié', 'Vie'],
    goal: raw.goal ?? 'Fuerza',
    favoriteMusic,
    favoriteSong,
    shareContact: Boolean(raw.shareContact ?? true),
    bio: sanitizeText(String(raw.bio ?? ''), FIELD_LIMITS.MAX_BIO_LEN),
    onboardingComplete: Boolean(raw.onboardingComplete ?? true),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

const WELCOME_TOUR_KEY_PREFIX = 'majanayim_welcome_tour_seen_';

export function hasSeenWelcomeTour(uid: string): boolean {
  try {
    return localStorage.getItem(`${WELCOME_TOUR_KEY_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeTourSeen(uid: string): void {
  try {
    localStorage.setItem(`${WELCOME_TOUR_KEY_PREFIX}${uid}`, '1');
  } catch {
    // Ignore storage issues safely
  }
}

export function loadLocalState(): LocalGymState {
  try {
    localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return {
        profile: null,
        routines: [],
        workouts: [],
        attendance: [],
        follows: [],
        connections: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalGymState>;
    return {
      profile: parsed.profile ? normalizeUserProfile(parsed.profile) : null,
      routines: Array.isArray(parsed.routines) ? parsed.routines : [],
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
      follows: Array.isArray(parsed.follows) ? parsed.follows : [],
      connections: Array.isArray(parsed.connections) ? parsed.connections : [],
    };
  } catch {
    return {
      profile: null,
      routines: [],
      workouts: [],
      attendance: [],
      follows: [],
      connections: [],
    };
  }
}

export function saveLocalState(state: LocalGymState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function clearLocalState(): void {
  try {
    localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function buildSanitizedSongPayload(song?: FavoriteSong | null): Record<string, unknown> | null {
  if (!song || !song.title.trim() || !song.artist.trim()) return null;
  const payload: Record<string, unknown> = {
    title: sanitizeText(song.title, FIELD_LIMITS.MAX_SONG_TITLE_LEN),
    artist: sanitizeText(song.artist, FIELD_LIMITS.MAX_SONG_ARTIST_LEN),
    source:
      song.source === 'spotify' || song.source === 'itunes' || song.source === 'manual'
        ? song.source
        : 'manual',
  };
  if (song.artworkUrl && song.artworkUrl.startsWith('https://')) {
    payload.artworkUrl = sanitizeText(song.artworkUrl, FIELD_LIMITS.MAX_SONG_ARTWORK_LEN);
  }
  if (song.previewUrl && song.previewUrl.startsWith('https://')) {
    payload.previewUrl = sanitizeText(song.previewUrl, FIELD_LIMITS.MAX_SONG_PREVIEW_LEN);
  }
  return payload;
}

function buildSanitizedProfilePayload(profile: UserProfile, isCreate: boolean) {
  const arrivalTime = isValidTimeHHMM(profile.arrivalTime) ? profile.arrivalTime : '07:00';
  const departureTime = isValidTimeHHMM(profile.departureTime) ? profile.departureTime : '08:30';
  const schedule = deriveScheduleSlot(arrivalTime);
  const socialNetwork: SocialNetworkType =
    profile.socialNetwork === 'instagram' || profile.socialNetwork === 'facebook'
      ? profile.socialNetwork
      : '';
  const socialHandle = socialNetwork
    ? sanitizeSocialHandle(socialNetwork, profile.socialHandle)
    : '';
  const songPayload = buildSanitizedSongPayload(profile.favoriteSong);
  const musicLabel = sanitizeText(
    formatFavoriteSongLabel(profile.favoriteSong, profile.favoriteMusic),
    FIELD_LIMITS.MAX_MUSIC_LEN,
  );

  const payload: Record<string, unknown> = {
    uid: profile.uid,
    name: sanitizeText(profile.name, FIELD_LIMITS.MAX_NAME_LEN),
    age: Math.min(FIELD_LIMITS.MAX_AGE, Math.max(FIELD_LIMITS.MIN_AGE, Math.round(profile.age))),
    photoUrl: sanitizeText(profile.photoUrl || '', FIELD_LIMITS.MAX_PHOTO_LEN),
    whatsapp: sanitizeText(profile.whatsapp || '', FIELD_LIMITS.MAX_WHATSAPP_LEN),
    instagram: '',
    socialNetwork,
    socialHandle,
    schedule,
    arrivalTime,
    departureTime,
    trainingDays: profile.trainingDays.slice(0, 7),
    goal: profile.goal,
    favoriteMusic: musicLabel,
    shareContact: Boolean(profile.shareContact),
    bio: sanitizeText(profile.bio || '', FIELD_LIMITS.MAX_BIO_LEN),
    updatedAt: serverTimestamp(),
  };

  if (songPayload) {
    payload.favoriteSong = songPayload;
  }

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function buildSanitizedCommunityPayload(profile: UserProfile, isCreate: boolean) {
  const arrivalTime = isValidTimeHHMM(profile.arrivalTime) ? profile.arrivalTime : '07:00';
  const departureTime = isValidTimeHHMM(profile.departureTime) ? profile.departureTime : '08:30';
  const schedule = deriveScheduleSlot(arrivalTime);
  const socialNetwork: SocialNetworkType =
    profile.shareContact &&
    (profile.socialNetwork === 'instagram' || profile.socialNetwork === 'facebook')
      ? profile.socialNetwork
      : '';
  const socialHandle =
    profile.shareContact && socialNetwork
      ? sanitizeSocialHandle(socialNetwork, profile.socialHandle)
      : '';
  const songPayload = buildSanitizedSongPayload(profile.favoriteSong);
  const musicLabel = sanitizeText(
    formatFavoriteSongLabel(profile.favoriteSong, profile.favoriteMusic),
    FIELD_LIMITS.MAX_MUSIC_LEN,
  );

  const payload: Record<string, unknown> = {
    uid: profile.uid,
    name: sanitizeText(profile.name, FIELD_LIMITS.MAX_NAME_LEN),
    age: Math.min(FIELD_LIMITS.MAX_AGE, Math.max(FIELD_LIMITS.MIN_AGE, Math.round(profile.age))),
    photoUrl: sanitizeText(profile.photoUrl || '', FIELD_LIMITS.MAX_PHOTO_LEN),
    schedule,
    arrivalTime,
    departureTime,
    trainingDays: profile.trainingDays.slice(0, 7),
    goal: profile.goal,
    favoriteMusic: musicLabel,
    instagram: '',
    socialNetwork,
    socialHandle,
    whatsapp: profile.shareContact
      ? sanitizeText(profile.whatsapp || '', FIELD_LIMITS.MAX_WHATSAPP_LEN)
      : '',
    bio: sanitizeText(profile.bio || '', FIELD_LIMITS.MAX_BIO_LEN),
    isPublic: true,
    isDemo: false,
    updatedAt: serverTimestamp(),
  };

  if (songPayload) {
    payload.favoriteSong = songPayload;
  }

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function syncUserProfileToFirestore(profile: UserProfile): Promise<void> {
  const userPath = `users/${profile.uid}`;
  const communityPath = `community/${profile.uid}`;
  const userRef = doc(db, 'users', profile.uid);
  const communityRef = doc(db, 'community', profile.uid);

  let userExists = false;
  try {
    const snap = await getDoc(userRef);
    userExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  try {
    if (userExists) {
      await updateDoc(userRef, buildSanitizedProfilePayload(profile, false));
    } else {
      await setDoc(userRef, buildSanitizedProfilePayload(profile, true));
    }
  } catch (error) {
    handleFirestoreError(error, userExists ? OperationType.UPDATE : OperationType.CREATE, userPath);
  }

  let communityExists = false;
  try {
    const cSnap = await getDoc(communityRef);
    communityExists = cSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, communityPath);
  }

  try {
    if (communityExists) {
      await updateDoc(communityRef, buildSanitizedCommunityPayload(profile, false));
    } else {
      await setDoc(communityRef, buildSanitizedCommunityPayload(profile, true));
    }
  } catch (error) {
    handleFirestoreError(
      error,
      communityExists ? OperationType.UPDATE : OperationType.CREATE,
      communityPath,
    );
  }
}

export async function fetchUserProfileFromFirestore(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return normalizeUserProfile({
      uid: String(data.uid ?? uid),
      name: String(data.name ?? ''),
      age: Number(data.age ?? 25),
      photoUrl: String(data.photoUrl ?? ''),
      whatsapp: String(data.whatsapp ?? ''),
      instagram: String(data.instagram ?? ''),
      socialNetwork: data.socialNetwork,
      socialHandle: data.socialHandle,
      schedule: data.schedule,
      arrivalTime: data.arrivalTime,
      departureTime: data.departureTime,
      trainingDays: Array.isArray(data.trainingDays) ? data.trainingDays : ['Lun', 'Mié', 'Vie'],
      goal: data.goal,
      favoriteMusic: String(data.favoriteMusic ?? ''),
      favoriteSong: normalizeFavoriteSong(data.favoriteSong),
      shareContact: Boolean(data.shareContact ?? true),
      bio: String(data.bio ?? ''),
      onboardingComplete: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureStarterRoutinesInFirestore(uid: string): Promise<Routine[]> {
  const routinesPath = `users/${uid}/routines`;
  try {
    const q = query(collection(db, 'users', uid, 'routines'), where('ownerId', '==', uid));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          name: String(data.name ?? ''),
          split: data.split,
          dayOfWeek: data.dayOfWeek,
          exercises: Array.isArray(data.exercises) ? data.exercises : [],
        } as Routine;
      });
    }

    const starters = createStarterRoutines(uid);
    for (const routine of starters) {
      await setDoc(doc(db, 'users', uid, 'routines', routine.id), {
        ownerId: uid,
        name: sanitizeText(routine.name, FIELD_LIMITS.MAX_NAME_LEN),
        split: routine.split,
        dayOfWeek: routine.dayOfWeek,
        exercises: routine.exercises.slice(0, FIELD_LIMITS.MAX_EXERCISES_PER_ROUTINE),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return starters;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, routinesPath);
  }
}

export async function saveRoutineToFirestore(uid: string, routine: Routine): Promise<void> {
  const path = `users/${uid}/routines/${routine.id}`;
  const ref = doc(db, 'users', uid, 'routines', routine.id);
  try {
    const snap = await getDoc(ref);
    const sanitizedExercises = routine.exercises.slice(0, FIELD_LIMITS.MAX_EXERCISES_PER_ROUTINE);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: sanitizeText(routine.name, FIELD_LIMITS.MAX_NAME_LEN),
        split: routine.split,
        dayOfWeek: routine.dayOfWeek,
        exercises: sanitizedExercises,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        name: sanitizeText(routine.name, FIELD_LIMITS.MAX_NAME_LEN),
        split: routine.split,
        dayOfWeek: routine.dayOfWeek,
        exercises: sanitizedExercises,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRoutineFromFirestore(uid: string, routineId: string): Promise<void> {
  const path = `users/${uid}/routines/${routineId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'routines', routineId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveWorkoutToFirestore(uid: string, workout: WorkoutLog): Promise<void> {
  const path = `users/${uid}/workouts/${workout.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'workouts', workout.id), {
      ownerId: uid,
      routineId: workout.routineId,
      routineName: sanitizeText(workout.routineName, FIELD_LIMITS.MAX_NAME_LEN),
      split: workout.split,
      durationSeconds: Math.max(0, Math.round(workout.durationSeconds)),
      totalVolumeKg: Math.max(0, Number(workout.totalVolumeKg)),
      completedDateKey: workout.completedDateKey,
      entries: workout.entries.slice(0, FIELD_LIMITS.MAX_ENTRIES_PER_WORKOUT),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAttendanceToFirestore(
  uid: string,
  record: AttendanceRecord,
): Promise<void> {
  const path = `users/${uid}/attendance/${record.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'attendance', record.id), {
      ownerId: uid,
      dateKey: record.dateKey,
      scheduleSlot: record.scheduleSlot,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function followMemberInFirestore(
  follower: UserProfile,
  target: CommunityMember,
): Promise<void> {
  const followId = buildFollowId(follower.uid, target.uid);
  const path = `follows/${followId}`;
  const followRef = doc(db, 'follows', followId);
  const targetCommunityRef = doc(db, 'community', target.uid);
  try {
    const [followSnap, targetSnap] = await Promise.all([
      getDoc(followRef),
      getDoc(targetCommunityRef),
    ]);
    if (followSnap.exists()) return;

    const batch = writeBatch(db);
    batch.set(followRef, {
      followerUid: follower.uid,
      targetUid: target.uid,
      followerName: sanitizeText(follower.name, FIELD_LIMITS.MAX_NAME_LEN),
      targetName: sanitizeText(target.name, FIELD_LIMITS.MAX_NAME_LEN),
      createdAt: serverTimestamp(),
    });
    if (targetSnap.exists()) {
      const current = Number(targetSnap.data()?.followersCount ?? 0);
      batch.update(targetCommunityRef, {
        followersCount: Math.max(0, current) + 1,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function unfollowMemberInFirestore(
  followerUid: string,
  targetUid: string,
): Promise<void> {
  const followId = buildFollowId(followerUid, targetUid);
  const path = `follows/${followId}`;
  const followRef = doc(db, 'follows', followId);
  const targetCommunityRef = doc(db, 'community', targetUid);
  try {
    const [followSnap, targetSnap] = await Promise.all([
      getDoc(followRef),
      getDoc(targetCommunityRef),
    ]);
    if (!followSnap.exists()) return;

    const batch = writeBatch(db);
    batch.delete(followRef);
    if (targetSnap.exists()) {
      const current = Number(targetSnap.data()?.followersCount ?? 0);
      if (current > 0) {
        batch.update(targetCommunityRef, {
          followersCount: current - 1,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function sendConnectionRequestInFirestore(
  requester: UserProfile,
  recipient: CommunityMember,
): Promise<void> {
  const pairIds = canonicalPairIds(requester.uid, recipient.uid);
  const connectionId = buildConnectionId(requester.uid, recipient.uid);
  const path = `connections/${connectionId}`;
  try {
    await setDoc(doc(db, 'connections', connectionId), {
      pairIds,
      requesterUid: requester.uid,
      recipientUid: recipient.uid,
      requesterName: sanitizeText(requester.name, FIELD_LIMITS.MAX_NAME_LEN),
      recipientName: sanitizeText(recipient.name, FIELD_LIMITS.MAX_NAME_LEN),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptConnectionRequestInFirestore(connectionId: string): Promise<void> {
  const path = `connections/${connectionId}`;
  const connRef = doc(db, 'connections', connectionId);
  try {
    const connSnap = await getDoc(connRef);
    if (!connSnap.exists()) return;
    const connData = connSnap.data();
    if (connData?.status !== 'pending') return;

    const pair = Array.isArray(connData.pairIds) ? connData.pairIds.map(String) : [];
    const [snapA, snapB] = await Promise.all([
      pair[0] ? getDoc(doc(db, 'community', pair[0])) : Promise.resolve(null),
      pair[1] ? getDoc(doc(db, 'community', pair[1])) : Promise.resolve(null),
    ]);

    const batch = writeBatch(db);
    batch.update(connRef, {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    for (const commSnap of [snapA, snapB]) {
      if (commSnap && commSnap.exists()) {
        const current = Number(commSnap.data()?.connectionsCount ?? 0);
        batch.update(commSnap.ref, {
          connectionsCount: Math.max(0, current) + 1,
          lastConnectionId: connectionId,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteConnectionInFirestore(connectionId: string): Promise<void> {
  const path = `connections/${connectionId}`;
  const connRef = doc(db, 'connections', connectionId);
  try {
    const connSnap = await getDoc(connRef);
    if (!connSnap.exists()) return;
    const connData = connSnap.data();

    if (connData?.status === 'accepted') {
      const pair = Array.isArray(connData.pairIds) ? connData.pairIds.map(String) : [];
      const [snapA, snapB] = await Promise.all([
        pair[0] ? getDoc(doc(db, 'community', pair[0])) : Promise.resolve(null),
        pair[1] ? getDoc(doc(db, 'community', pair[1])) : Promise.resolve(null),
      ]);

      const batch = writeBatch(db);
      batch.delete(connRef);
      for (const commSnap of [snapA, snapB]) {
        if (commSnap && commSnap.exists()) {
          const current = Number(commSnap.data()?.connectionsCount ?? 0);
          if (current > 0) {
            batch.update(commSnap.ref, {
              connectionsCount: current - 1,
              lastConnectionId: connectionId,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      await batch.commit();
    } else {
      await deleteDoc(connRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteUserAccountDataInFirestore(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const [routinesSnap, workoutsSnap, attendanceSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'routines'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'workouts'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'users', uid, 'attendance'), where('ownerId', '==', uid))),
    ]);

    const batch = writeBatch(db);
    routinesSnap.docs.forEach((d) => batch.delete(d.ref));
    workoutsSnap.docs.forEach((d) => batch.delete(d.ref));
    attendanceSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'community', uid));
    batch.delete(doc(db, 'users', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export function subscribeUserCollections(
  uid: string,
  callbacks: {
    onRoutines: (routines: Routine[]) => void;
    onWorkouts: (workouts: WorkoutLog[]) => void;
    onAttendance: (attendance: AttendanceRecord[]) => void;
    onCommunity: (members: CommunityMember[]) => void;
    onFollows: (follows: FollowRelation[]) => void;
    onConnections: (connections: ConnectionRelation[]) => void;
  },
): () => void {
  const routinesPath = `users/${uid}/routines`;
  const workoutsPath = `users/${uid}/workouts`;
  const attendancePath = `users/${uid}/attendance`;
  const communityPath = 'community';
  const followsPath = 'follows';
  const connectionsPath = 'connections';

  const unsubRoutines = onSnapshot(
    query(collection(db, 'users', uid, 'routines'), where('ownerId', '==', uid)),
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          name: String(data.name ?? ''),
          split: data.split,
          dayOfWeek: data.dayOfWeek,
          exercises: Array.isArray(data.exercises) ? data.exercises : [],
        } as Routine;
      });
      callbacks.onRoutines(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, routinesPath),
  );

  const unsubWorkouts = onSnapshot(
    query(collection(db, 'users', uid, 'workouts'), where('ownerId', '==', uid)),
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          routineId: String(data.routineId ?? ''),
          routineName: String(data.routineName ?? ''),
          split: data.split,
          durationSeconds: Number(data.durationSeconds ?? 0),
          totalVolumeKg: Number(data.totalVolumeKg ?? 0),
          completedDateKey: String(data.completedDateKey ?? ''),
          entries: Array.isArray(data.entries) ? data.entries : [],
          createdAt:
            data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        } as WorkoutLog;
      });
      callbacks.onWorkouts(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, workoutsPath),
  );

  const unsubAttendance = onSnapshot(
    query(collection(db, 'users', uid, 'attendance'), where('ownerId', '==', uid)),
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          dateKey: String(data.dateKey ?? ''),
          scheduleSlot: data.scheduleSlot,
          createdAt:
            data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        } as AttendanceRecord;
      });
      callbacks.onAttendance(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, attendancePath),
  );

  const unsubCommunity = onSnapshot(
    query(collection(db, 'community'), where('isPublic', '==', true)),
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        const fallbackSlot: ScheduleSlot =
          data.schedule && SCHEDULE_OPTIONS.some((o) => o.value === data.schedule)
            ? data.schedule
            : 'Mañana';
        const defaults = defaultTimesForSlot(fallbackSlot);
        const arrivalTime =
          typeof data.arrivalTime === 'string' && isValidTimeHHMM(data.arrivalTime)
            ? data.arrivalTime
            : defaults.arrivalTime;
        const departureTime =
          typeof data.departureTime === 'string' && isValidTimeHHMM(data.departureTime)
            ? data.departureTime
            : defaults.departureTime;
        const legacyIg = String(data.instagram ?? '').trim();
        const socialNetwork: SocialNetworkType =
          data.socialNetwork === 'instagram' || data.socialNetwork === 'facebook'
            ? data.socialNetwork
            : legacyIg
              ? 'instagram'
              : '';
        const socialHandle = socialNetwork
          ? sanitizeSocialHandle(socialNetwork, String(data.socialHandle ?? legacyIg))
          : '';
        const favoriteSong = normalizeFavoriteSong(data.favoriteSong);
        return {
          id: d.id,
          uid: String(data.uid ?? d.id),
          name: String(data.name ?? ''),
          age: typeof data.age === 'number' ? data.age : undefined,
          photoUrl: String(data.photoUrl ?? ''),
          schedule: fallbackSlot,
          arrivalTime,
          departureTime,
          trainingDays: Array.isArray(data.trainingDays) ? data.trainingDays : [],
          goal: data.goal,
          favoriteMusic: formatFavoriteSongLabel(
            favoriteSong,
            String(data.favoriteMusic ?? ''),
          ),
          favoriteSong,
          instagram: socialNetwork === 'instagram' ? socialHandle : '',
          socialNetwork,
          socialHandle,
          whatsapp: String(data.whatsapp ?? ''),
          bio: String(data.bio ?? ''),
          followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
          connectionsCount: typeof data.connectionsCount === 'number' ? data.connectionsCount : 0,
          isPublic: Boolean(data.isPublic),
          isDemo: Boolean(data.isDemo),
        } as CommunityMember;
      });
      callbacks.onCommunity(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, communityPath),
  );

  let followingDocs: FollowRelation[] = [];
  let followerDocs: FollowRelation[] = [];

  const emitFollows = () => {
    const map = new Map<string, FollowRelation>();
    for (const f of [...followingDocs, ...followerDocs]) {
      map.set(f.id, f);
    }
    callbacks.onFollows(Array.from(map.values()));
  };

  const mapFollowDoc = (d: { id: string; data: () => Record<string, unknown> }): FollowRelation => {
    const data = d.data();
    return {
      id: d.id,
      followerUid: String(data.followerUid ?? ''),
      targetUid: String(data.targetUid ?? ''),
      followerName: String(data.followerName ?? ''),
      targetName: String(data.targetName ?? ''),
      createdAt:
        (data.createdAt as { toDate?: () => Date } | undefined)?.toDate?.()?.toISOString?.() ??
        new Date().toISOString(),
    };
  };

  const unsubFollowing = onSnapshot(
    query(collection(db, 'follows'), where('followerUid', '==', uid)),
    (snap) => {
      followingDocs = snap.docs.map(mapFollowDoc);
      emitFollows();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, followsPath),
  );

  const unsubFollowers = onSnapshot(
    query(collection(db, 'follows'), where('targetUid', '==', uid)),
    (snap) => {
      followerDocs = snap.docs.map(mapFollowDoc);
      emitFollows();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, followsPath),
  );

  const unsubConnections = onSnapshot(
    query(collection(db, 'connections'), where('pairIds', 'array-contains', uid)),
    (snap) => {
      const list: ConnectionRelation[] = snap.docs.map((d) => {
        const data = d.data();
        const rawPair = Array.isArray(data.pairIds) ? data.pairIds.map(String) : [uid, ''];
        const pairIds: [string, string] = [rawPair[0] ?? '', rawPair[1] ?? ''];
        return {
          id: d.id,
          pairIds,
          requesterUid: String(data.requesterUid ?? ''),
          recipientUid: String(data.recipientUid ?? ''),
          requesterName: String(data.requesterName ?? ''),
          recipientName: String(data.recipientName ?? ''),
          status: data.status === 'accepted' ? 'accepted' : 'pending',
          createdAt:
            data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
          updatedAt:
            data.updatedAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
        };
      });
      callbacks.onConnections(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, connectionsPath),
  );

  return () => {
    unsubRoutines();
    unsubWorkouts();
    unsubAttendance();
    unsubCommunity();
    unsubFollowing();
    unsubFollowers();
    unsubConnections();
  };
}
