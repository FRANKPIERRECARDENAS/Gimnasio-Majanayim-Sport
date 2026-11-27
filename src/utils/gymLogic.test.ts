import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConnectionId,
  buildFollowId,
  buildInstagramUrl,
  buildWhatsAppUrl,
  calculateAttendanceStreak,
  calculateWorkoutVolume,
  computeLevelAndBadges,
  computeMemberSocialCounts,
  computePersonalRecords,
  computeWeightEvolution,
  deriveScheduleSlot,
  filterCommunityMembers,
  formatFavoriteSongLabel,
  formatTrainingSchedule,
  getConnectionViewState,
  parseSongParts,
  sanitizeSocialHandle,
  schedulesOverlap,
  validateProfileInput,
} from './gymLogic';
import { AttendanceRecord, CommunityMember, ConnectionRelation, FollowRelation, WorkoutLog } from '../types/gym';

test('calculateAttendanceStreak counts consecutive days including today', () => {
  const records: AttendanceRecord[] = [
    { id: '1', ownerId: 'u1', dateKey: '2026-11-27', scheduleSlot: 'Mañana', createdAt: '' },
    { id: '2', ownerId: 'u1', dateKey: '2026-11-26', scheduleSlot: 'Mañana', createdAt: '' },
    { id: '3', ownerId: 'u1', dateKey: '2026-11-25', scheduleSlot: 'Mañana', createdAt: '' },
    { id: '4', ownerId: 'u1', dateKey: '2026-11-20', scheduleSlot: 'Mañana', createdAt: '' },
  ];
  const res = calculateAttendanceStreak(records, '2026-11-27');
  assert.equal(res.streakDays, 3);
  assert.equal(res.totalDays, 4);
  assert.equal(res.checkedInToday, true);
});

test('calculateAttendanceStreak returns 0 when gap exceeds 1 day', () => {
  const records: AttendanceRecord[] = [
    { id: '1', ownerId: 'u1', dateKey: '2026-11-24', scheduleSlot: 'Tarde', createdAt: '' },
  ];
  const res = calculateAttendanceStreak(records, '2026-11-27');
  assert.equal(res.streakDays, 0);
  assert.equal(res.totalDays, 1);
  assert.equal(res.checkedInToday, false);
});

test('calculateWorkoutVolume sums only completed sets', () => {
  const vol = calculateWorkoutVolume([
    {
      exerciseId: 'e1',
      exerciseName: 'Press de banca',
      muscleGroup: 'Pecho',
      sets: [
        { setNumber: 1, weightKg: 60, reps: 10, completed: true },
        { setNumber: 2, weightKg: 80, reps: 8, completed: false },
      ],
    },
  ]);
  assert.equal(vol, 600);
});

test('computePersonalRecords and computeWeightEvolution derive solely from real logs', () => {
  const workouts: WorkoutLog[] = [
    {
      id: 'w1',
      ownerId: 'u1',
      routineId: 'r1',
      routineName: 'Empuje',
      split: 'Push',
      durationSeconds: 1800,
      totalVolumeKg: 1000,
      completedDateKey: '2026-11-20',
      createdAt: '',
      entries: [
        {
          exerciseId: 'e1',
          exerciseName: 'Sentadilla con barra',
          muscleGroup: 'Cuádriceps',
          sets: [{ setNumber: 1, weightKg: 100, reps: 5, completed: true }],
        },
      ],
    },
    {
      id: 'w2',
      ownerId: 'u1',
      routineId: 'r1',
      routineName: 'Pierna',
      split: 'Legs',
      durationSeconds: 2100,
      totalVolumeKg: 1500,
      completedDateKey: '2026-11-25',
      createdAt: '',
      entries: [
        {
          exerciseId: 'e1',
          exerciseName: 'Sentadilla con barra',
          muscleGroup: 'Cuádriceps',
          sets: [{ setNumber: 1, weightKg: 115, reps: 5, completed: true }],
        },
      ],
    },
  ];

  const prs = computePersonalRecords(workouts);
  assert.equal(prs.length, 1);
  assert.equal(prs[0].maxWeightKg, 115);

  const evo = computeWeightEvolution(workouts, 'Sentadilla con barra');
  assert.deepEqual(evo, [
    { dateKey: '2026-11-20', maxWeightKg: 100 },
    { dateKey: '2026-11-25', maxWeightKg: 115 },
  ]);
});

test('computeLevelAndBadges accurately unlocks earned achievements', () => {
  const zero = computeLevelAndBadges(0, 0, 0);
  assert.equal(zero.level.currentPoints, 0);
  assert.equal(zero.badges.every((b) => !b.unlocked), true);

  const { level, badges } = computeLevelAndBadges(1, 3, 3);
  assert.equal(level.levelNumber, 2);
  assert.equal(level.title, 'Plata');
  assert.equal(badges.find((b) => b.id === 'first-visit')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'first-session')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'streak-3')?.unlocked, true);
  assert.equal(badges.find((b) => b.id === 'first-week')?.unlocked, false);
  assert.equal(badges.find((b) => b.id === 'constancy-5')?.unlocked, false);

  const veteran = computeLevelAndBadges(10, 20, 7);
  assert.equal(veteran.level.levelNumber, 4);
  assert.equal(veteran.badges.find((b) => b.id === 'first-week')?.unlocked, true);
  assert.equal(veteran.badges.find((b) => b.id === 'ten-workouts')?.unlocked, true);
  assert.equal(veteran.badges.find((b) => b.id === 'monthly-constancy')?.unlocked, true);
});

test('filterCommunityMembers prioritizes matching schedule and filters by goal', () => {
  const members: CommunityMember[] = [
    {
      id: '1',
      uid: '1',
      name: 'Ana',
      photoUrl: '',
      schedule: 'Noche',
      arrivalTime: '19:00',
      departureTime: '20:30',
      trainingDays: ['Lun'],
      goal: 'Fuerza',
      favoriteMusic: 'Rock',
      favoriteSong: { title: 'Back in Black', artist: 'AC/DC', source: 'manual' },
      instagram: '',
      socialNetwork: '',
      socialHandle: '',
      whatsapp: '',
      isPublic: true,
    },
    {
      id: '2',
      uid: '2',
      name: 'Luis',
      photoUrl: '',
      schedule: 'Mañana',
      arrivalTime: '07:00',
      departureTime: '08:30',
      trainingDays: ['Lun'],
      goal: 'Fuerza',
      favoriteMusic: 'Rap',
      favoriteSong: { title: 'Lose Yourself', artist: 'Eminem', source: 'manual' },
      instagram: '',
      socialNetwork: '',
      socialHandle: '',
      whatsapp: '',
      isPublic: true,
    },
  ];
  const res = filterCommunityMembers(members, {
    goal: 'Fuerza',
    preferredSchedule: 'Mañana',
  });
  assert.equal(res[0].name, 'Luis');
  assert.equal(res[1].name, 'Ana');

  const byArtist = filterCommunityMembers(members, { query: 'eminem' });
  assert.equal(byArtist.length, 1);
  assert.equal(byArtist[0].name, 'Luis');
});

test('validateProfileInput rejects invalid name, out-of-range age, or inverted hours', () => {
  assert.equal(validateProfileInput({ name: ' ', age: 25 }).valid, false);
  assert.equal(validateProfileInput({ name: 'Carlos', age: 10 }).valid, false);
  assert.equal(
    validateProfileInput({
      name: 'Carlos',
      age: 26,
      arrivalTime: '20:00',
      departureTime: '18:00',
    }).valid,
    false,
  );
  assert.equal(
    validateProfileInput({
      name: 'Carlos',
      age: 26,
      arrivalTime: '18:00',
      departureTime: '20:00',
    }).valid,
    true,
  );
});

test('formatTrainingSchedule renders compact weekday ranges and 12h time windows', () => {
  assert.equal(
    formatTrainingSchedule(['Lun', 'Mar', 'Mié', 'Jue', 'Vie'], '18:00', '20:00'),
    'Lun. a vie. · 6:00–8:00 PM',
  );
  assert.equal(
    formatTrainingSchedule(['Lun', 'Mié', 'Vie'], '07:00', '08:30'),
    'Lun · Mié · Vie · 7:00–8:30 AM',
  );
  assert.equal(deriveScheduleSlot('06:30'), 'Mañana');
  assert.equal(deriveScheduleSlot('12:00'), 'Mediodía');
  assert.equal(deriveScheduleSlot('18:00'), 'Tarde');
  assert.equal(deriveScheduleSlot('20:00'), 'Noche');
});

test('schedulesOverlap detects overlapping days and time ranges', () => {
  const a = {
    trainingDays: ['Lun', 'Mié', 'Vie'] as const,
    arrivalTime: '18:00',
    departureTime: '20:00',
    schedule: 'Tarde' as const,
  };
  const b = {
    trainingDays: ['Mié', 'Jue'] as const,
    arrivalTime: '19:00',
    departureTime: '21:00',
    schedule: 'Noche' as const,
  };
  const c = {
    trainingDays: ['Mié'] as const,
    arrivalTime: '07:00',
    departureTime: '08:00',
    schedule: 'Mañana' as const,
  };
  assert.equal(
    schedulesOverlap({ ...a, trainingDays: [...a.trainingDays] }, { ...b, trainingDays: [...b.trainingDays] }),
    true,
  );
  assert.equal(
    schedulesOverlap({ ...a, trainingDays: [...a.trainingDays] }, { ...c, trainingDays: [...c.trainingDays] }),
    false,
  );
});

test('sanitizeSocialHandle enforces single-network clean handle formatting', () => {
  assert.equal(sanitizeSocialHandle('instagram', 'https://instagram.com/carlos.fit/'), '@carlos.fit');
  assert.equal(sanitizeSocialHandle('facebook', 'https://www.facebook.com/carlos.majanayim/'), 'carlos.majanayim');
  assert.equal(sanitizeSocialHandle('', '@anything'), '');
  assert.equal(formatFavoriteSongLabel({ title: 'Numb', artist: 'Linkin Park' }), 'Numb — Linkin Park');
});

test('social relationship IDs and connection state transitions work deterministically', () => {
  assert.equal(buildFollowId('u2', 'u1'), 'u2__u1');
  assert.equal(buildConnectionId('u2', 'u1'), 'u1__u2');
  assert.equal(buildConnectionId('u1', 'u2'), 'u1__u2');

  const pendingReq: ConnectionRelation = {
    id: 'u1__u2',
    pairIds: ['u1', 'u2'],
    requesterUid: 'u1',
    recipientUid: 'u2',
    requesterName: 'Ana',
    recipientName: 'Luis',
    status: 'pending',
    createdAt: '',
    updatedAt: '',
  };
  assert.equal(getConnectionViewState(undefined, 'u1'), 'none');
  assert.equal(getConnectionViewState(pendingReq, 'u1'), 'sent');
  assert.equal(getConnectionViewState(pendingReq, 'u2'), 'incoming');
  assert.equal(getConnectionViewState({ ...pendingReq, status: 'accepted' }, 'u1'), 'connected');
});

test('social URL builders sanitize handles and digits', () => {
  assert.equal(buildInstagramUrl(' @carlos.fit! '), 'https://instagram.com/carlos.fit');
  assert.equal(buildWhatsAppUrl('+52 (55) 1234-5678'), 'https://wa.me/525512345678');
  assert.equal(buildWhatsAppUrl('123'), null);
});

test('computeMemberSocialCounts merges baseline demo counts and live relations accurately', () => {
  const follows: FollowRelation[] = [
    { id: 'u1__demo-1', followerUid: 'u1', targetUid: 'demo-1', followerName: 'A', targetName: 'B', createdAt: '' },
    { id: 'u1__real-2', followerUid: 'u1', targetUid: 'real-2', followerName: 'A', targetName: 'C', createdAt: '' },
  ];
  const connections: ConnectionRelation[] = [
    {
      id: 'demo-1__u1',
      pairIds: ['demo-1', 'u1'],
      requesterUid: 'u1',
      recipientUid: 'demo-1',
      requesterName: 'A',
      recipientName: 'B',
      status: 'accepted',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'real-2__u1',
      pairIds: ['real-2', 'u1'],
      requesterUid: 'u1',
      recipientUid: 'real-2',
      requesterName: 'A',
      recipientName: 'C',
      status: 'pending',
      createdAt: '',
      updatedAt: '',
    },
  ];

  assert.deepEqual(
    computeMemberSocialCounts(
      { uid: 'demo-1', isDemo: true, followersCount: 18, connectionsCount: 11 },
      follows,
      connections,
    ),
    { followersCount: 19, connectionsCount: 12 },
  );

  assert.deepEqual(
    computeMemberSocialCounts(
      { uid: 'real-2', isDemo: false, followersCount: 4, connectionsCount: 2 },
      follows,
      connections,
    ),
    { followersCount: 4, connectionsCount: 2 },
  );

  assert.deepEqual(parseSongParts(null, 'Numb — Linkin Park'), {
    title: 'Numb',
    artist: 'Linkin Park',
  });
});
