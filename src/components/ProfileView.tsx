import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { Award, Camera, CheckCircle2, Crown, Edit3, LogOut, Music, Trash2, Upload, X } from 'lucide-react';
import {
  AttendanceRecord,
  ConnectionRelation,
  DAYS_ORDER,
  DayOfWeek,
  FIELD_LIMITS,
  FavoriteSong,
  FitnessGoal,
  FollowRelation,
  GOAL_OPTIONS,
  SocialNetworkType,
  UserProfile,
  WorkoutLog,
} from '../types/gym';
import {
  calculateAttendanceStreak,
  computeLevelAndBadges,
  computePersonalRecords,
  computeWeightEvolution,
  deriveScheduleSlot,
  formatDurationCompact,
  formatFavoriteSongLabel,
  formatTrainingSchedule,
  sanitizeSocialHandle,
  sanitizeText,
  validateProfileInput,
} from '../utils/gymLogic';
import { mapGoogleAuthError } from '../utils/authErrors';
import { BrandCrest } from './BrandCrest';
import { MemberAvatar } from './MemberAvatar';
import { MusicPicker } from './MusicPicker';
import { PhotoCropperModal } from './PhotoCropperModal';
import { RelationsTab } from './SocialRelationsSheet';

interface ProfileViewProps {
  profile: UserProfile;
  workouts: WorkoutLog[];
  attendance: AttendanceRecord[];
  follows: FollowRelation[];
  connections: ConnectionRelation[];
  authUid: string | null;
  onUpdateProfile: (next: UserProfile) => Promise<void>;
  onCheckInAttendance: () => Promise<void>;
  onOpenRelations: (tab: RelationsTab) => void;
  onGoogleSignIn: () => Promise<unknown>;
  onSignOut: () => Promise<void>;
  onDeleteProfile?: () => Promise<void>;
}

export function ProfileView({
  profile,
  workouts,
  attendance,
  follows,
  connections,
  authUid,
  onUpdateProfile,
  onCheckInAttendance,
  onOpenRelations,
  onGoogleSignIn,
  onSignOut,
  onDeleteProfile,
}: ProfileViewProps) {
  const [subTab, setSubTab] = useState<'progreso' | 'asistencia'>('progreso');
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(String(profile.age));
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl);
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp);
  const [socialNetwork, setSocialNetwork] = useState<SocialNetworkType>(profile.socialNetwork);
  const [socialHandle, setSocialHandle] = useState(profile.socialHandle);
  const [arrivalTime, setArrivalTime] = useState(profile.arrivalTime);
  const [departureTime, setDepartureTime] = useState(profile.departureTime);
  const [trainingDays, setTrainingDays] = useState<DayOfWeek[]>(profile.trainingDays);
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [favoriteSong, setFavoriteSong] = useState<FavoriteSong | null>(
    profile.favoriteSong ?? null,
  );
  const [shareContact, setShareContact] = useState(profile.shareContact);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [syncingGoogle, setSyncingGoogle] = useState(false);
  const [syncError, setSyncError] = useState('');

  const [pendingCropSrc, setPendingCropSrc] = useState<string | null>(null);
  const [cropMode, setCropMode] = useState<'instant' | 'modal'>('instant');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSyncGoogle = async () => {
    setSyncingGoogle(true);
    setSyncError('');
    try {
      await onGoogleSignIn();
    } catch (err) {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      const mapped = mapGoogleAuthError(err, host);
      setSyncError(mapped.message);
    } finally {
      setSyncingGoogle(false);
    }
  };

  const triggerGalleryPicker = (mode: 'instant' | 'modal') => {
    setCropMode(mode);
    fileInputRef.current?.click();
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPendingCropSrc(objectUrl);
  };

  const closeCropper = () => {
    if (pendingCropSrc) {
      URL.revokeObjectURL(pendingCropSrc);
    }
    setPendingCropSrc(null);
  };

  const { streakDays, totalDays, checkedInToday } = calculateAttendanceStreak(attendance);
  const prs = computePersonalRecords(workouts);
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const chartExercise = selectedExercise || prs[0]?.exerciseName || '';
  const evolution = computeWeightEvolution(workouts, chartExercise || undefined);
  const { level, badges } = computeLevelAndBadges(
    workouts.length,
    totalDays,
    streakDays,
  );

  const totalVolume = workouts.reduce((sum, w) => sum + (w.totalVolumeKg || 0), 0);

  const followersCount = follows.filter((f) => f.targetUid === profile.uid).length;
  const followingCount = follows.filter((f) => f.followerUid === profile.uid).length;
  const connectionsCount = connections.filter((c) => c.status === 'accepted').length;
  const incomingCount = connections.filter(
    (c) => c.status === 'pending' && c.recipientUid === profile.uid,
  ).length;

  const scheduleSummary = formatTrainingSchedule(
    profile.trainingDays,
    profile.arrivalTime,
    profile.departureTime,
    profile.schedule,
  );
  const songSummary = formatFavoriteSongLabel(profile.favoriteSong, profile.favoriteMusic);

  const openEditModal = () => {
    setName(profile.name);
    setAge(String(profile.age));
    setPhotoUrl(profile.photoUrl);
    setWhatsapp(profile.whatsapp);
    setSocialNetwork(profile.socialNetwork);
    setSocialHandle(profile.socialHandle);
    setArrivalTime(profile.arrivalTime);
    setDepartureTime(profile.departureTime);
    setTrainingDays(profile.trainingDays);
    setGoal(profile.goal);
    setFavoriteSong(profile.favoriteSong ?? null);
    setShareContact(profile.shareContact);
    setBio(profile.bio ?? '');
    setEditError('');
    setConfirmDeleteOpen(false);
    setEditing(true);
  };

  const selectSocialNetwork = (net: 'instagram' | 'facebook') => {
    if (socialNetwork === net) {
      setSocialNetwork('');
      setSocialHandle('');
    } else {
      setSocialNetwork(net);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateProfileInput({
      name,
      age,
      arrivalTime,
      departureTime,
    });
    if (!check.valid) {
      setEditError(
        check.errors.name || check.errors.age || check.errors.time || 'Revisa tus datos',
      );
      return;
    }
    if (trainingDays.length === 0) {
      setEditError('Elige al menos un día');
      return;
    }
    setSaving(true);
    try {
      const cleanHandle = sanitizeSocialHandle(socialNetwork, socialHandle);
      const effectiveNet: SocialNetworkType = cleanHandle ? socialNetwork : '';
      const musicLabel = sanitizeText(
        formatFavoriteSongLabel(favoriteSong),
        FIELD_LIMITS.MAX_MUSIC_LEN,
      );
      await onUpdateProfile({
        ...profile,
        name: sanitizeText(name, FIELD_LIMITS.MAX_NAME_LEN),
        age: Math.round(Number(age)),
        photoUrl: sanitizeText(photoUrl, FIELD_LIMITS.MAX_PHOTO_LEN),
        whatsapp: sanitizeText(whatsapp, FIELD_LIMITS.MAX_WHATSAPP_LEN),
        instagram: '',
        socialNetwork: effectiveNet,
        socialHandle: cleanHandle,
        schedule: deriveScheduleSlot(arrivalTime),
        arrivalTime,
        departureTime,
        trainingDays,
        goal,
        favoriteMusic: musicLabel,
        favoriteSong,
        shareContact,
        bio: sanitizeText(bio, FIELD_LIMITS.MAX_BIO_LEN),
        updatedAt: new Date().toISOString(),
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const maxChartWeight = Math.max(1, ...evolution.map((p) => p.maxWeightKg));

  return (
    <div className="space-y-6">
      {/* Hidden Gallery File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFilePick}
        className="hidden"
        aria-label="Subir foto de perfil desde galería"
      />

      <div className="lg:hidden flex items-center justify-between">
        <BrandCrest size="sm" showWordmark />
      </div>

      {/* Profile Summary Header (Private Profile) */}
      <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex items-center gap-4 min-w-0">
            <MemberAvatar src={profile.photoUrl} name={profile.name} size="lg" goldRing />
            <button
              type="button"
              onClick={() => triggerGalleryPicker('instant')}
              aria-label="Cambiar foto de perfil"
              className="absolute -bottom-1 left-9 w-8 h-8 rounded-full bg-[#FF0000] hover:bg-[#E60000] border-2 border-[#121212] flex items-center justify-center text-white shadow cursor-pointer transition-colors"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-display font-extrabold text-white truncate">
                  {profile.name}
                </h1>
                <Crown className="w-4 h-4 text-[#FFD700] shrink-0" aria-hidden="true" />
              </div>
              <p className="text-xs text-[#B3B3B3] mt-0.5 truncate">
                {profile.goal} · Nivel {level.title}
              </p>
              <p className="text-xs text-[#FFD700] mt-0.5 tabular-nums truncate">
                {scheduleSummary}
              </p>
              {songSummary && (
                <p className="text-xs text-[#B3B3B3] mt-0.5 flex items-center gap-1 truncate">
                  <Music className="w-3 h-3 text-[#FFD700] shrink-0" aria-hidden="true" />
                  <span className="truncate">{songSummary}</span>
                </p>
              )}
              {profile.bio && (
                <p className="text-xs text-white/75 mt-1 line-clamp-2">{profile.bio}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openEditModal}
              className="min-h-[44px] px-4 rounded-xl bg-[#1C1C1E] hover:bg-[#262629] border border-white/15 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              <span>Editar perfil</span>
            </button>
            {authUid ? (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Cerrar sesión"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1C1C1E] hover:bg-[#262629] border border-white/15 flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSyncGoogle}
                disabled={syncingGoogle}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#FF0000] hover:bg-[#E60000] text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
              >
                {syncingGoogle ? 'Conectando...' : 'Sincronizar'}
              </button>
            )}
          </div>
        </div>

        {syncError && (
          <p className="text-xs text-[#FF0000]" role="alert">
            {syncError}
          </p>
        )}

        {/* Private Social Summary & Visibility */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onOpenRelations('seguidores')}
              className="text-[#B3B3B3] hover:text-white cursor-pointer tabular-nums"
            >
              <span className="font-bold text-white">{followersCount}</span> Seguidores
            </button>
            <button
              type="button"
              onClick={() => onOpenRelations('seguidos')}
              className="text-[#B3B3B3] hover:text-white cursor-pointer tabular-nums"
            >
              <span className="font-bold text-white">{followingCount}</span> Seguidos
            </button>
            <button
              type="button"
              onClick={() => onOpenRelations('conexiones')}
              className="text-[#B3B3B3] hover:text-white cursor-pointer tabular-nums"
            >
              <span className="font-bold text-[#FFD700]">{connectionsCount}</span> Conexiones
              {incomingCount > 0 ? ` · ${incomingCount} nueva` : ''}
            </button>
          </div>
          <span className="text-[11px] text-[#B3B3B3]">
            {profile.shareContact ? 'Contacto público' : 'Contacto oculto'}
          </span>
        </div>
      </section>

      {/* Segmented Switch: Mi Progreso | Mi Asistencia */}
      <div
        className="grid grid-cols-2 gap-1.5 p-1 bg-[#121212] border border-white/10 rounded-xl"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'progreso'}
          onClick={() => setSubTab('progreso')}
          className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            subTab === 'progreso'
              ? 'bg-[#FF0000] text-white'
              : 'text-[#B3B3B3] hover:text-white'
          }`}
        >
          Mi Progreso
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'asistencia'}
          onClick={() => setSubTab('asistencia')}
          className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            subTab === 'asistencia'
              ? 'bg-[#FF0000] text-white'
              : 'text-[#B3B3B3] hover:text-white'
          }`}
        >
          Mi Asistencia
        </button>
      </div>

      {subTab === 'progreso' ? (
        <div className="space-y-5">
          {/* Core Real Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#121212] border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-[#B3B3B3]">Sesiones</p>
              <p className="text-2xl font-display font-extrabold text-white mt-1 tabular-nums">
                {workouts.length}
              </p>
            </div>
            <div className="bg-[#121212] border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-[#B3B3B3]">Días</p>
              <p className="text-2xl font-display font-extrabold text-white mt-1 tabular-nums">
                {totalDays}
              </p>
            </div>
            <div className="bg-[#121212] border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-[#B3B3B3]">Volumen kg</p>
              <p className="text-2xl font-display font-extrabold text-[#FFD700] mt-1 tabular-nums">
                {totalVolume}
              </p>
            </div>
          </div>

          {/* Gold Badges & Level (Verifiable In-App Rewards) */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#FFD700] font-semibold">Nivel {level.levelNumber}</p>
                  <h2 className="text-lg font-display font-bold text-white">{level.title}</h2>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-white tabular-nums block">
                    {level.currentPoints}/{level.nextThreshold} pts
                  </span>
                  <span className="text-[11px] text-[#B3B3B3]">
                    1 pt por asistencia · 2 pts por sesión
                  </span>
                </div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black overflow-hidden">
                <div
                  className="h-full bg-[#FFD700] transition-[width] duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((level.currentPoints / Math.max(1, level.nextThreshold)) * 100))}%`,
                  }}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-xl p-3 border ${
                    badge.unlocked
                      ? 'bg-[#1A1605] border-[#FFD700]/50'
                      : 'bg-[#0A0A0A] border-white/10'
                  }`}
                >
                  <Award
                    className={`w-5 h-5 mb-2 ${
                      badge.unlocked ? 'text-[#FFD700]' : 'text-[#737373]'
                    }`}
                    aria-hidden="true"
                  />
                  <p
                    className={`text-xs font-semibold ${
                      badge.unlocked ? 'text-white' : 'text-white/70'
                    }`}
                  >
                    {badge.title}
                  </p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      badge.unlocked ? 'text-[#B3B3B3]' : 'text-[#737373]'
                    }`}
                  >
                    {badge.requirementLabel}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Weight Evolution Chart (Strictly Real Data) */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-display font-bold text-white">
                Evolución de pesos
              </h2>
              {prs.length > 0 && (
                <select
                  aria-label="Seleccionar ejercicio"
                  value={chartExercise}
                  onChange={(e) => setSelectedExercise(e.target.value)}
                  className="min-h-[38px] bg-black border border-white/15 rounded-xl px-3 text-xs text-white outline-none max-w-[180px]"
                >
                  {prs.map((pr) => (
                    <option key={pr.exerciseName} value={pr.exerciseName}>
                      {pr.exerciseName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {evolution.length === 0 ? (
              <p className="text-xs text-[#B3B3B3] py-4">
                Completa una sesión para ver tu progreso real.
              </p>
            ) : (
              <div className="space-y-2">
                <svg
                  viewBox="0 0 320 110"
                  className="w-full h-28 overflow-visible"
                  role="img"
                  aria-label="Gráfico de evolución de pesos"
                >
                  <line x1="0" y1="95" x2="320" y2="95" stroke="#27272A" strokeWidth="1" />
                  {evolution.map((pt, idx) => {
                    const barW = Math.min(28, 240 / evolution.length);
                    const step = 300 / Math.max(1, evolution.length);
                    const x = 16 + idx * step;
                    const barH = Math.max(12, Math.round((pt.maxWeightKg / maxChartWeight) * 72));
                    const y = 95 - barH;
                    return (
                      <g key={`${pt.dateKey}-${idx}`}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx="4"
                          fill="#FF0000"
                        />
                        <text
                          x={x + barW / 2}
                          y={y - 5}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10"
                          fontWeight="700"
                        >
                          {pt.maxWeightKg}
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <div className="flex justify-between text-[11px] text-[#B3B3B3] tabular-nums">
                  <span>{evolution[0]?.dateKey}</span>
                  <span>{evolution[evolution.length - 1]?.dateKey}</span>
                </div>
              </div>
            )}
          </section>

          {/* Personal Records */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-display font-bold text-white">
              Récords personales
            </h2>
            {prs.length === 0 ? (
              <p className="text-xs text-[#B3B3B3]">Sin récords registrados todavía.</p>
            ) : (
              <div className="divide-y divide-white/10">
                {prs.slice(0, 6).map((pr) => (
                  <div
                    key={pr.exerciseName}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {pr.exerciseName}
                      </p>
                      <p className="text-xs text-[#B3B3B3] tabular-nums">{pr.dateKey}</p>
                    </div>
                    <span className="text-base font-display font-extrabold text-[#FFD700] tabular-nums shrink-0">
                      {pr.maxWeightKg} kg
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Workout History */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-display font-bold text-white">
              Historial de entrenamientos
            </h2>
            {workouts.length === 0 ? (
              <p className="text-xs text-[#B3B3B3]">Sin entrenamientos registrados.</p>
            ) : (
              <div className="divide-y divide-white/10">
                {[...workouts]
                  .sort((a, b) => b.completedDateKey.localeCompare(a.completedDateKey))
                  .map((w) => (
                    <div
                      key={w.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {w.routineName}
                        </p>
                        <p className="text-xs text-[#B3B3B3] tabular-nums">
                          {w.completedDateKey} · {w.split} ·{' '}
                          {formatDurationCompact(w.durationSeconds)}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-white tabular-nums shrink-0">
                        {w.totalVolumeKg} kg
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Check-in Primary CTA */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#FFD700] font-semibold">Racha actual</p>
                <p className="text-3xl font-display font-black text-white tabular-nums mt-0.5">
                  {streakDays} {streakDays === 1 ? 'día' : 'días'}
                </p>
                <p className="text-xs text-[#B3B3B3] mt-1 tabular-nums">
                  Total asistido: {totalDays} · {scheduleSummary}
                </p>
              </div>
              <Crown className="w-10 h-10 text-[#FFD700]/80 shrink-0" aria-hidden="true" />
            </div>

            <button
              type="button"
              onClick={onCheckInAttendance}
              disabled={checkedInToday}
              className={`w-full min-h-[50px] rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                checkedInToday
                  ? 'bg-[#1C1C1E] text-[#FFD700] border border-[#FFD700]/40 cursor-default'
                  : 'bg-[#FF0000] hover:bg-[#E60000] text-white cursor-pointer'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>
                {checkedInToday ? 'Visita registrada hoy' : 'Registrar asistencia'}
              </span>
            </button>
          </section>

          {/* Attendance History */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-display font-bold text-white">
              Historial de visitas
            </h2>
            {attendance.length === 0 ? (
              <p className="text-xs text-[#B3B3B3]">Sin visitas registradas aún.</p>
            ) : (
              <div className="divide-y divide-white/10">
                {[...attendance]
                  .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
                  .map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3 flex items-center justify-between text-sm"
                    >
                      <span className="font-semibold text-white tabular-nums">
                        {rec.dateKey}
                      </span>
                      <span className="text-xs text-[#B3B3B3]">{rec.scheduleSlot}</span>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
        >
          <div className="w-full sm:max-w-lg bg-[#121212] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2
                id="edit-profile-title"
                className="text-lg font-display font-bold text-white"
              >
                Editar perfil
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Cerrar edición"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1C1C1E] flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center gap-4">
                <MemberAvatar src={photoUrl} name={name || profile.name} size="lg" goldRing />
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => triggerGalleryPicker('modal')}
                    className="min-h-[44px] px-3.5 rounded-xl bg-black hover:bg-[#1C1C1E] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#FF0000]" aria-hidden="true" />
                    <span>Cambiar foto (1:1)</span>
                  </button>
                  {photoUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="min-h-[44px] px-3 text-xs text-[#B3B3B3] hover:text-white cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="edit-name" className="block text-xs text-[#B3B3B3] mb-1">
                    Nombre
                  </label>
                  <input
                    id="edit-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-age" className="block text-xs text-[#B3B3B3] mb-1">
                    Edad
                  </label>
                  <input
                    id="edit-age"
                    type="number"
                    min={14}
                    max={99}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                  />
                </div>
              </div>

              {/* Training Days + Arrival & Departure Hours */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="block text-xs text-[#B3B3B3]">Horario habitual</span>
                  <span className="text-[11px] text-[#FFD700] tabular-nums">
                    {formatTrainingSchedule(trainingDays, arrivalTime, departureTime)}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAYS_ORDER.map((day) => {
                    const active = trainingDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setTrainingDays((prev) =>
                            prev.includes(day)
                              ? prev.filter((d) => d !== day)
                              : [...prev, day],
                          )
                        }
                        className={`min-h-[40px] rounded-lg text-xs font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#FFD700] border-[#FFD700] text-black'
                            : 'bg-black border-white/15 text-[#B3B3B3]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-arrival" className="block text-xs text-[#B3B3B3] mb-1">
                      Hora llegada
                    </label>
                    <input
                      id="edit-arrival"
                      type="time"
                      value={arrivalTime}
                      onChange={(e) => setArrivalTime(e.target.value)}
                      className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-departure" className="block text-xs text-[#B3B3B3] mb-1">
                      Hora salida
                    </label>
                    <input
                      id="edit-departure"
                      type="time"
                      value={departureTime}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="edit-goal" className="block text-xs text-[#B3B3B3] mb-1">
                  Objetivo fitness
                </label>
                <select
                  id="edit-goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value as FitnessGoal)}
                  className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white outline-none"
                >
                  {GOAL_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-bio" className="block text-xs text-[#B3B3B3] mb-1">
                  Biografía breve
                </label>
                <input
                  id="edit-bio"
                  type="text"
                  maxLength={FIELD_LIMITS.MAX_BIO_LEN}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tu enfoque o estilo de entrenamiento"
                  className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white outline-none"
                />
              </div>

              {/* Song Picker */}
              <MusicPicker value={favoriteSong} onChange={setFavoriteSong} />

              {/* WhatsApp + Mutually Exclusive Social Network */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div>
                  <label htmlFor="edit-wa" className="block text-xs text-[#B3B3B3] mb-1">
                    WhatsApp
                  </label>
                  <input
                    id="edit-wa"
                    type="tel"
                    maxLength={FIELD_LIMITS.MAX_WHATSAPP_LEN}
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+52 55 1234 5678"
                    className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs text-[#B3B3B3]">
                    Red social (elige una) · Link o nombre de usuario
                  </span>
                  <div className="grid grid-cols-2 gap-2" role="group" aria-label="Elegir red social">
                    <button
                      type="button"
                      onClick={() => selectSocialNetwork('instagram')}
                      aria-pressed={socialNetwork === 'instagram'}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        socialNetwork === 'instagram'
                          ? 'bg-[#FF0000] border-[#FF0000] text-white'
                          : 'bg-black border-white/15 text-[#B3B3B3] hover:text-white'
                      }`}
                    >
                      Instagram
                    </button>
                    <button
                      type="button"
                      onClick={() => selectSocialNetwork('facebook')}
                      aria-pressed={socialNetwork === 'facebook'}
                      className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        socialNetwork === 'facebook'
                          ? 'bg-[#FF0000] border-[#FF0000] text-white'
                          : 'bg-black border-white/15 text-[#B3B3B3] hover:text-white'
                      }`}
                    >
                      Facebook
                    </button>
                  </div>
                  {socialNetwork !== '' && (
                    <div>
                      <label htmlFor="edit-social" className="sr-only">
                        Usuario de {socialNetwork === 'instagram' ? 'Instagram' : 'Facebook'}
                      </label>
                      <input
                        id="edit-social"
                        type="text"
                        maxLength={FIELD_LIMITS.MAX_SOCIAL_HANDLE_LEN}
                        value={socialHandle}
                        onChange={(e) => setSocialHandle(e.target.value)}
                        placeholder={
                          socialNetwork === 'instagram' ? '@usuario' : 'Nombre en Facebook'
                        }
                        className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white outline-none"
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#B3B3B3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareContact}
                    onChange={(e) => setShareContact(e.target.checked)}
                    className="w-4 h-4 accent-[#FF0000]"
                  />
                  <span>Publicar contacto en comunidad</span>
                </label>
              </div>

              {editError && (
                <p className="text-xs text-[#FF0000]" role="alert">
                  {editError}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] bg-[#FF0000] hover:bg-[#E60000] text-white font-display font-bold text-sm rounded-xl cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>

              {onDeleteProfile && (
                <div className="pt-3 border-t border-white/10">
                  {!confirmDeleteOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="w-full min-h-[40px] text-xs font-medium text-[#B3B3B3] hover:text-[#FF0000] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Eliminar mi perfil</span>
                    </button>
                  ) : (
                    <div className="bg-black border border-[#FF0000]/40 rounded-xl p-3 space-y-2.5">
                      <p className="text-xs text-[#B3B3B3] text-center">
                        Se eliminarán tu perfil, rutinas y registros de este dispositivo y cuenta.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOpen(false)}
                          disabled={deleting}
                          className="min-h-[38px] rounded-lg bg-[#1C1C1E] text-xs font-semibold text-white cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={async () => {
                            setDeleting(true);
                            try {
                              await onDeleteProfile();
                            } finally {
                              setDeleting(false);
                              setConfirmDeleteOpen(false);
                              setEditing(false);
                            }
                          }}
                          className="min-h-[38px] rounded-lg bg-[#FF0000] hover:bg-[#E60000] text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                        >
                          {deleting ? 'Eliminando...' : 'Confirmar'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      <PhotoCropperModal
        imageSrc={pendingCropSrc}
        onCancel={closeCropper}
        onConfirm={async (croppedDataUrl) => {
          closeCropper();
          setPhotoUrl(croppedDataUrl);
          if (cropMode === 'instant') {
            await onUpdateProfile({
              ...profile,
              photoUrl: sanitizeText(croppedDataUrl, FIELD_LIMITS.MAX_PHOTO_LEN),
              updatedAt: new Date().toISOString(),
            });
          }
        }}
      />
    </div>
  );
}
