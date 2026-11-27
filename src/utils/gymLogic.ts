import {
  AttendanceRecord,
  BadgeItem,
  CommunityMember,
  ConnectionRelation,
  DAYS_ORDER,
  DayOfWeek,
  FIELD_LIMITS,
  FavoriteSong,
  FitnessGoal,
  FollowRelation,
  LevelStatus,
  ScheduleSlot,
  SocialNetworkType,
  WorkoutEntryLog,
  WorkoutLog,
} from '../types/gym';

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDayOfWeek(now: Date = new Date()): DayOfWeek {
  const map: DayOfWeek[] = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return map[now.getDay()];
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function calculateAttendanceStreak(
  records: AttendanceRecord[],
  todayKey: string = getTodayDateKey(),
): { streakDays: number; totalDays: number; checkedInToday: boolean } {
  const uniqueDates = new Set(records.map((r) => r.dateKey));
  const totalDays = uniqueDates.size;
  const checkedInToday = uniqueDates.has(todayKey);

  if (totalDays === 0) {
    return { streakDays: 0, totalDays: 0, checkedInToday: false };
  }

  let cursor = checkedInToday ? todayKey : shiftDateKey(todayKey, -1);
  if (!uniqueDates.has(cursor)) {
    return { streakDays: 0, totalDays, checkedInToday };
  }

  let streakDays = 0;
  while (uniqueDates.has(cursor)) {
    streakDays += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return { streakDays, totalDays, checkedInToday };
}

export function calculateWorkoutVolume(entries: WorkoutEntryLog[]): number {
  let total = 0;
  for (const entry of entries) {
    for (const setItem of entry.sets) {
      if (setItem.completed && setItem.weightKg >= 0 && setItem.reps > 0) {
        total += setItem.weightKg * setItem.reps;
      }
    }
  }
  return Math.round(total);
}

export function computePersonalRecords(workouts: WorkoutLog[]) {
  const byExercise = new Map<
    string,
    {
      exerciseName: string;
      maxWeightKg: number;
      bestVolumeKg: number;
      dateKey: string;
    }
  >();

  for (const workout of workouts) {
    for (const entry of workout.entries) {
      const completedSets = entry.sets.filter((s) => s.completed && s.weightKg > 0);
      if (completedSets.length === 0) continue;

      const maxSetWeight = Math.max(...completedSets.map((s) => s.weightKg));
      const entryVolume = completedSets.reduce((acc, s) => acc + s.weightKg * s.reps, 0);
      const existing = byExercise.get(entry.exerciseName);

      if (!existing) {
        byExercise.set(entry.exerciseName, {
          exerciseName: entry.exerciseName,
          maxWeightKg: maxSetWeight,
          bestVolumeKg: Math.round(entryVolume),
          dateKey: workout.completedDateKey,
        });
      } else {
        const updatedWeight = Math.max(existing.maxWeightKg, maxSetWeight);
        const updatedVol = Math.max(existing.bestVolumeKg, Math.round(entryVolume));
        const dateKey =
          maxSetWeight >= existing.maxWeightKg ? workout.completedDateKey : existing.dateKey;
        byExercise.set(entry.exerciseName, {
          exerciseName: entry.exerciseName,
          maxWeightKg: updatedWeight,
          bestVolumeKg: updatedVol,
          dateKey,
        });
      }
    }
  }

  return Array.from(byExercise.values()).sort((a, b) => b.maxWeightKg - a.maxWeightKg);
}

export interface WeightPoint {
  dateKey: string;
  maxWeightKg: number;
}

export function computeWeightEvolution(
  workouts: WorkoutLog[],
  exerciseName?: string,
): WeightPoint[] {
  const sorted = [...workouts].sort((a, b) =>
    a.completedDateKey.localeCompare(b.completedDateKey),
  );
  const points: WeightPoint[] = [];

  for (const w of sorted) {
    let bestWeight = 0;
    for (const entry of w.entries) {
      if (exerciseName && entry.exerciseName !== exerciseName) continue;
      for (const s of entry.sets) {
        if (s.completed && s.weightKg > bestWeight) {
          bestWeight = s.weightKg;
        }
      }
    }
    if (bestWeight > 0) {
      points.push({ dateKey: w.completedDateKey, maxWeightKg: bestWeight });
    }
  }

  return points.slice(-8);
}

export function computeLevelAndBadges(
  workoutsCount: number,
  attendanceCount: number,
  streakDays: number,
): { level: LevelStatus; badges: BadgeItem[] } {
  const currentPoints = workoutsCount * 2 + attendanceCount;
  let levelNumber = 1;
  let title = 'Iniciado';
  let nextThreshold = 5;

  if (currentPoints >= 30) {
    levelNumber = 4;
    title = 'Corona Majanayim';
    nextThreshold = 50;
  } else if (currentPoints >= 15) {
    levelNumber = 3;
    title = 'Oro';
    nextThreshold = 30;
  } else if (currentPoints >= 5) {
    levelNumber = 2;
    title = 'Plata';
    nextThreshold = 15;
  }

  const badges: BadgeItem[] = [
    {
      id: 'first-visit',
      title: 'Primera visita',
      requirementLabel: '1 asistencia',
      category: 'asistencia',
      unlocked: attendanceCount >= 1,
    },
    {
      id: 'first-session',
      title: 'Primera sesión',
      requirementLabel: '1 rutina completa',
      category: 'objetivo',
      unlocked: workoutsCount >= 1,
    },
    {
      id: 'streak-3',
      title: 'Tres días activos',
      requirementLabel: 'Racha de 3 días',
      category: 'racha',
      unlocked: streakDays >= 3,
    },
    {
      id: 'first-week',
      title: 'Primera semana',
      requirementLabel: '7 asistencias',
      category: 'asistencia',
      unlocked: attendanceCount >= 7 || streakDays >= 7,
    },
    {
      id: 'constancy-5',
      title: 'Objetivo cumplido',
      requirementLabel: '5 entrenamientos',
      category: 'objetivo',
      unlocked: workoutsCount >= 5,
    },
    {
      id: 'ten-workouts',
      title: 'Diez entrenamientos',
      requirementLabel: '10 sesiones',
      category: 'constancia',
      unlocked: workoutsCount >= 10,
    },
    {
      id: 'monthly-constancy',
      title: 'Constancia mensual',
      requirementLabel: '20 asistencias',
      category: 'constancia',
      unlocked: attendanceCount >= 20,
    },
  ];

  return {
    level: { levelNumber, title, nextThreshold, currentPoints },
    badges,
  };
}

export function isValidTimeHHMM(val: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(val);
}

export function timeHHMMToMinutes(val: string): number {
  const [h, m] = val.split(':').map(Number);
  return h * 60 + m;
}

export function deriveScheduleSlot(arrivalTime: string): ScheduleSlot {
  if (!isValidTimeHHMM(arrivalTime)) return 'Mañana';
  const mins = timeHHMMToMinutes(arrivalTime);
  if (mins < 11 * 60) return 'Mañana';
  if (mins < 15 * 60) return 'Mediodía';
  if (mins < 19 * 60) return 'Tarde';
  return 'Noche';
}

export function formatTime12hParts(hhmm: string): { time: string; period: 'AM' | 'PM' } {
  const [h, m] = hhmm.split(':').map(Number);
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return {
    time: `${hour12}:${String(m).padStart(2, '0')}`,
    period,
  };
}

export function formatTimeRange12h(arrivalTime: string, departureTime: string): string {
  if (!isValidTimeHHMM(arrivalTime) || !isValidTimeHHMM(departureTime)) return '';
  const start = formatTime12hParts(arrivalTime);
  const end = formatTime12hParts(departureTime);
  if (start.period === end.period) {
    return `${start.time}–${end.time} ${end.period}`;
  }
  return `${start.time} ${start.period}–${end.time} ${end.period}`;
}

const DAY_LOWER_ABBR: Record<DayOfWeek, string> = {
  Lun: 'lun.',
  Mar: 'mar.',
  Mié: 'mié.',
  Jue: 'jue.',
  Vie: 'vie.',
  Sáb: 'sáb.',
  Dom: 'dom.',
};

const DAY_CAP_ABBR: Record<DayOfWeek, string> = {
  Lun: 'Lun.',
  Mar: 'Mar.',
  Mié: 'Mié.',
  Jue: 'Jue.',
  Vie: 'Vie.',
  Sáb: 'Sáb.',
  Dom: 'Dom.',
};

export function formatTrainingDaysSummary(days: DayOfWeek[]): string {
  if (!days || days.length === 0) return '';
  const sorted = [...new Set(days)].sort(
    (a, b) => DAYS_ORDER.indexOf(a) - DAYS_ORDER.indexOf(b),
  );
  if (sorted.length >= 3) {
    const firstIdx = DAYS_ORDER.indexOf(sorted[0]);
    const lastIdx = DAYS_ORDER.indexOf(sorted[sorted.length - 1]);
    if (lastIdx - firstIdx + 1 === sorted.length) {
      return `${DAY_CAP_ABBR[sorted[0]]} a ${DAY_LOWER_ABBR[sorted[sorted.length - 1]]}`;
    }
  }
  return sorted.join(' · ');
}

export function formatTrainingSchedule(
  days: DayOfWeek[],
  arrivalTime?: string,
  departureTime?: string,
  fallbackSlot?: ScheduleSlot,
): string {
  const daysText = formatTrainingDaysSummary(days);
  const timeText =
    arrivalTime && departureTime ? formatTimeRange12h(arrivalTime, departureTime) : '';
  if (daysText && timeText) return `${daysText} · ${timeText}`;
  if (timeText) return timeText;
  if (daysText && fallbackSlot) return `${daysText} · ${fallbackSlot}`;
  return daysText || fallbackSlot || '';
}

export function schedulesOverlap(
  a: {
    trainingDays: DayOfWeek[];
    arrivalTime?: string;
    departureTime?: string;
    schedule: ScheduleSlot;
  },
  b: {
    trainingDays: DayOfWeek[];
    arrivalTime?: string;
    departureTime?: string;
    schedule: ScheduleSlot;
  },
): boolean {
  const sharedDay = a.trainingDays.some((d) => b.trainingDays.includes(d));
  if (!sharedDay) return false;
  if (
    a.arrivalTime &&
    a.departureTime &&
    b.arrivalTime &&
    b.departureTime &&
    isValidTimeHHMM(a.arrivalTime) &&
    isValidTimeHHMM(a.departureTime) &&
    isValidTimeHHMM(b.arrivalTime) &&
    isValidTimeHHMM(b.departureTime)
  ) {
    const aStart = timeHHMMToMinutes(a.arrivalTime);
    const aEnd = timeHHMMToMinutes(a.departureTime);
    const bStart = timeHHMMToMinutes(b.arrivalTime);
    const bEnd = timeHHMMToMinutes(b.departureTime);
    return aStart < bEnd && bStart < aEnd;
  }
  return a.schedule === b.schedule;
}

export function formatFavoriteSongLabel(
  song?: FavoriteSong | null,
  fallbackText?: string,
): string {
  if (song && song.title.trim()) {
    return song.artist.trim()
      ? `${song.title.trim()} — ${song.artist.trim()}`
      : song.title.trim();
  }
  return (fallbackText ?? '').trim();
}

export function sanitizeSocialHandle(network: SocialNetworkType, raw: string): string {
  if (!network) return '';
  let clean = raw.trim();
  if (network === 'instagram') {
    clean = clean.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/+$/, '');
    clean = clean.replace(/^@+/, '');
    if (clean) clean = `@${clean}`;
  } else if (network === 'facebook') {
    clean = clean.replace(/^https?:\/\/(www\.)?facebook\.com\//i, '').replace(/\/+$/, '');
  }
  return clean.slice(0, FIELD_LIMITS.MAX_SOCIAL_HANDLE_LEN);
}

export function canonicalPairIds(uidA: string, uidB: string): [string, string] {
  return uidA < uidB ? [uidA, uidB] : [uidB, uidA];
}

export function buildFollowId(followerUid: string, targetUid: string): string {
  return `${followerUid}__${targetUid}`;
}

export function buildConnectionId(uidA: string, uidB: string): string {
  const [first, second] = canonicalPairIds(uidA, uidB);
  return `${first}__${second}`;
}

export type ConnectionViewState = 'none' | 'sent' | 'incoming' | 'connected';

export function getConnectionViewState(
  connection: ConnectionRelation | undefined,
  currentUid: string,
): ConnectionViewState {
  if (!connection) return 'none';
  if (connection.status === 'accepted') return 'connected';
  if (connection.requesterUid === currentUid) return 'sent';
  if (connection.recipientUid === currentUid) return 'incoming';
  return 'none';
}

export function computeMemberSocialCounts(
  member: Pick<CommunityMember, 'uid' | 'isDemo' | 'followersCount' | 'connectionsCount'>,
  follows: FollowRelation[],
  connections: ConnectionRelation[],
): { followersCount: number; connectionsCount: number } {
  const localFollowCount = follows.filter((f) => f.targetUid === member.uid).length;
  const localConnCount = connections.filter(
    (c) => c.status === 'accepted' && c.pairIds.includes(member.uid),
  ).length;

  if (member.isDemo) {
    return {
      followersCount: Math.max(0, (member.followersCount ?? 0) + localFollowCount),
      connectionsCount: Math.max(0, (member.connectionsCount ?? 0) + localConnCount),
    };
  }

  return {
    followersCount: Math.max(member.followersCount ?? 0, localFollowCount),
    connectionsCount: Math.max(member.connectionsCount ?? 0, localConnCount),
  };
}

export function parseSongParts(
  song?: FavoriteSong | null,
  fallbackText?: string,
): { title: string; artist: string } | null {
  if (song?.title?.trim()) {
    return {
      title: song.title.trim(),
      artist: song.artist?.trim() || '',
    };
  }
  const clean = (fallbackText ?? '').trim();
  if (!clean) return null;
  const parts = clean.split(/\s*[—–-]\s*/);
  if (parts.length >= 2) {
    return { title: parts[0].trim(), artist: parts.slice(1).join(' ').trim() };
  }
  return { title: clean, artist: '' };
}

export function filterCommunityMembers(
  members: CommunityMember[],
  options: {
    schedule?: ScheduleSlot | 'Todos';
    goal?: FitnessGoal | 'Todos';
    query?: string;
    preferredSchedule?: ScheduleSlot;
  },
): CommunityMember[] {
  const queryNorm = (options.query ?? '').trim().toLowerCase();

  const filtered = members.filter((m) => {
    if (options.schedule && options.schedule !== 'Todos' && m.schedule !== options.schedule) {
      return false;
    }
    if (options.goal && options.goal !== 'Todos' && m.goal !== options.goal) {
      return false;
    }
    if (queryNorm.length > 0) {
      const songText = formatFavoriteSongLabel(m.favoriteSong, m.favoriteMusic);
      const schedText = formatTrainingSchedule(
        m.trainingDays,
        m.arrivalTime,
        m.departureTime,
        m.schedule,
      );
      const haystack = `${m.name} ${m.bio ?? ''} ${songText} ${m.goal} ${m.schedule} ${schedText}`.toLowerCase();
      if (!haystack.includes(queryNorm)) return false;
    }
    return true;
  });

  if (!options.preferredSchedule) return filtered;

  return [...filtered].sort((a, b) => {
    const aMatch = a.schedule === options.preferredSchedule ? 0 : 1;
    const bMatch = b.schedule === options.preferredSchedule ? 0 : 1;
    return aMatch - bMatch;
  });
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateProfileInput(input: {
  name: string;
  age: number | string;
  arrivalTime?: string;
  departureTime?: string;
}): { valid: boolean; errors: { name?: string; age?: string; time?: string } } {
  const errors: { name?: string; age?: string; time?: string } = {};
  const trimmedName = input.name.trim();
  const parsedAge = typeof input.age === 'number' ? input.age : Number(input.age);

  if (!trimmedName || trimmedName.length > FIELD_LIMITS.MAX_NAME_LEN) {
    errors.name = 'Ingresa tu nombre';
  }
  if (
    !Number.isInteger(parsedAge) ||
    parsedAge < FIELD_LIMITS.MIN_AGE ||
    parsedAge > FIELD_LIMITS.MAX_AGE
  ) {
    errors.age = `Edad entre ${FIELD_LIMITS.MIN_AGE} y ${FIELD_LIMITS.MAX_AGE}`;
  }

  if (input.arrivalTime !== undefined || input.departureTime !== undefined) {
    const arr = input.arrivalTime ?? '';
    const dep = input.departureTime ?? '';
    if (!isValidTimeHHMM(arr) || !isValidTimeHHMM(dep)) {
      errors.time = 'Define llegada y salida';
    } else if (timeHHMMToMinutes(dep) <= timeHHMMToMinutes(arr)) {
      errors.time = 'Salida debe ser posterior';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildInstagramUrl(handle: string): string | null {
  const clean = handle.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
  if (!clean) return null;
  return `https://instagram.com/${clean}`;
}

export function buildWhatsAppUrl(phone: string): string | null {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}`;
}

export function formatDurationCompact(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
