export type ScheduleSlot = 'Mañana' | 'Mediodía' | 'Tarde' | 'Noche';

export type FitnessGoal = 'Fuerza' | 'Hipertrofia' | 'Resistencia' | 'Bienestar';

export type SplitType = 'Push' | 'Pull' | 'Legs' | 'Upper' | 'Lower' | 'Full Body';

export type DayOfWeek = 'Lun' | 'Mar' | 'Mié' | 'Jue' | 'Vie' | 'Sáb' | 'Dom';

export type SocialNetworkType = 'instagram' | 'facebook' | '';

export interface FavoriteSong {
  title: string;
  artist: string;
  artworkUrl?: string;
  previewUrl?: string;
  source?: 'spotify' | 'itunes' | 'manual';
}

export type MuscleGroup =
  | 'Pecho'
  | 'Hombros'
  | 'Tríceps'
  | 'Espalda'
  | 'Bíceps'
  | 'Cuádriceps'
  | 'Femoral'
  | 'Glúteos'
  | 'Core'
  | 'Cuerpo completo';

export type AppTab = 'inicio' | 'comunidad' | 'rutinas' | 'perfil';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: number;
  reps: string;
  restSeconds: number;
}

export interface Routine {
  id: string;
  ownerId: string;
  name: string;
  split: SplitType;
  dayOfWeek: DayOfWeek;
  exercises: Exercise[];
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkoutSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface WorkoutEntryLog {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  sets: WorkoutSetLog[];
}

export interface WorkoutLog {
  id: string;
  ownerId: string;
  routineId: string;
  routineName: string;
  split: SplitType;
  durationSeconds: number;
  totalVolumeKg: number;
  completedDateKey: string;
  entries: WorkoutEntryLog[];
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  ownerId: string;
  dateKey: string;
  scheduleSlot: ScheduleSlot;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  age: number;
  photoUrl: string;
  whatsapp: string;
  instagram: string;
  socialNetwork: SocialNetworkType;
  socialHandle: string;
  schedule: ScheduleSlot;
  arrivalTime: string;
  departureTime: string;
  trainingDays: DayOfWeek[];
  goal: FitnessGoal;
  favoriteMusic: string;
  favoriteSong?: FavoriteSong | null;
  shareContact: boolean;
  bio?: string;
  onboardingComplete: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CommunityMember {
  id: string;
  uid: string;
  name: string;
  age?: number;
  photoUrl: string;
  schedule: ScheduleSlot;
  arrivalTime: string;
  departureTime: string;
  trainingDays: DayOfWeek[];
  goal: FitnessGoal;
  favoriteMusic: string;
  favoriteSong?: FavoriteSong | null;
  instagram: string;
  socialNetwork: SocialNetworkType;
  socialHandle: string;
  whatsapp: string;
  bio?: string;
  followersCount?: number;
  connectionsCount?: number;
  isPublic: boolean;
  isDemo?: boolean;
}

export interface FollowRelation {
  id: string;
  followerUid: string;
  targetUid: string;
  followerName: string;
  targetName: string;
  createdAt: string;
}

export type ConnectionStatus = 'pending' | 'accepted';

export interface ConnectionRelation {
  id: string;
  pairIds: [string, string];
  requesterUid: string;
  recipientUid: string;
  requesterName: string;
  recipientName: string;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PersonalRecord {
  exerciseName: string;
  maxWeightKg: number;
  bestVolumeKg: number;
  dateKey: string;
}

export interface BadgeItem {
  id: string;
  title: string;
  requirementLabel: string;
  category?: 'asistencia' | 'racha' | 'constancia' | 'objetivo';
  unlocked: boolean;
}

export interface LevelStatus {
  levelNumber: number;
  title: string;
  nextThreshold: number;
  currentPoints: number;
}

export const FIELD_LIMITS = {
  MAX_NAME_LEN: 80,
  MIN_AGE: 14,
  MAX_AGE: 99,
  MAX_PHOTO_LEN: 50000,
  MAX_WHATSAPP_LEN: 30,
  MAX_INSTAGRAM_LEN: 60,
  MAX_SOCIAL_HANDLE_LEN: 60,
  MAX_BIO_LEN: 160,
  MAX_MUSIC_LEN: 160,
  MAX_SONG_TITLE_LEN: 80,
  MAX_SONG_ARTIST_LEN: 80,
  MAX_SONG_ARTWORK_LEN: 300,
  MAX_SONG_PREVIEW_LEN: 500,
  MAX_EXERCISES_PER_ROUTINE: 12,
  MAX_ENTRIES_PER_WORKOUT: 15,
} as const;

export const SCHEDULE_OPTIONS: { value: ScheduleSlot; hours: string; defaultArrival: string; defaultDeparture: string }[] = [
  { value: 'Mañana', hours: '06:00 – 10:00', defaultArrival: '07:00', defaultDeparture: '08:30' },
  { value: 'Mediodía', hours: '11:00 – 14:00', defaultArrival: '12:00', defaultDeparture: '13:30' },
  { value: 'Tarde', hours: '15:00 – 18:00', defaultArrival: '16:30', defaultDeparture: '18:00' },
  { value: 'Noche', hours: '19:00 – 22:00', defaultArrival: '19:00', defaultDeparture: '20:30' },
];

export const GOAL_OPTIONS: FitnessGoal[] = [
  'Fuerza',
  'Hipertrofia',
  'Resistencia',
  'Bienestar',
];

export const SPLIT_OPTIONS: { value: SplitType; focus: string }[] = [
  { value: 'Push', focus: 'Pecho, hombros y tríceps' },
  { value: 'Pull', focus: 'Espalda y bíceps' },
  { value: 'Legs', focus: 'Piernas completas' },
  { value: 'Upper', focus: 'Tren superior' },
  { value: 'Lower', focus: 'Tren inferior' },
  { value: 'Full Body', focus: 'Cuerpo completo' },
];

export const DAYS_ORDER: DayOfWeek[] = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
