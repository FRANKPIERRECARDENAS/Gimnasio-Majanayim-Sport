import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Upload } from 'lucide-react';
import {
  DAYS_ORDER,
  DayOfWeek,
  FIELD_LIMITS,
  FavoriteSong,
  FitnessGoal,
  GOAL_OPTIONS,
  SocialNetworkType,
  UserProfile,
} from '../types/gym';
import { BRAND_ASSETS } from '../data/seedData';
import {
  deriveScheduleSlot,
  formatFavoriteSongLabel,
  formatTrainingSchedule,
  sanitizeSocialHandle,
  sanitizeText,
  validateProfileInput,
} from '../utils/gymLogic';
import { BrandCrest, BrandLoader } from './BrandCrest';
import { MemberAvatar } from './MemberAvatar';
import { MusicPicker } from './MusicPicker';
import { PhotoCropperModal } from './PhotoCropperModal';

interface OnboardingFlowProps {
  initialProfile?: Partial<UserProfile> | null;
  authUid: string | null;
  authEmail: string | null;
  onGoogleSignIn: () => Promise<void>;
  onComplete: (profile: UserProfile) => Promise<void>;
}

const AVATAR_PRESETS = [
  { label: 'Perfil 1', url: BRAND_ASSETS.avatars.mateo },
  { label: 'Perfil 2', url: BRAND_ASSETS.avatars.valeria },
  { label: 'Perfil 3', url: BRAND_ASSETS.avatars.diego },
  { label: 'Perfil 4', url: BRAND_ASSETS.avatars.camila },
];

export function OnboardingFlow({
  initialProfile,
  authUid,
  authEmail,
  onGoogleSignIn,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [heroError, setHeroError] = useState(false);

  const [name, setName] = useState(initialProfile?.name ?? '');
  const [age, setAge] = useState(initialProfile?.age ? String(initialProfile.age) : '');
  const [photoUrl, setPhotoUrl] = useState(initialProfile?.photoUrl ?? '');
  const [whatsapp, setWhatsapp] = useState(initialProfile?.whatsapp ?? '');
  const [socialNetwork, setSocialNetwork] = useState<SocialNetworkType>(
    initialProfile?.socialNetwork || (initialProfile?.instagram ? 'instagram' : ''),
  );
  const [socialHandle, setSocialHandle] = useState(
    initialProfile?.socialHandle ?? initialProfile?.instagram ?? '',
  );
  const [shareContact, setShareContact] = useState(initialProfile?.shareContact ?? true);

  const [arrivalTime, setArrivalTime] = useState(initialProfile?.arrivalTime ?? '07:00');
  const [departureTime, setDepartureTime] = useState(initialProfile?.departureTime ?? '08:30');
  const [trainingDays, setTrainingDays] = useState<DayOfWeek[]>(
    initialProfile?.trainingDays ?? ['Lun', 'Mié', 'Vie'],
  );
  const [goal, setGoal] = useState<FitnessGoal>(initialProfile?.goal ?? 'Fuerza');
  const [favoriteSong, setFavoriteSong] = useState<FavoriteSong | null>(
    initialProfile?.favoriteSong ?? null,
  );

  const [errors, setErrors] = useState<{
    name?: string;
    age?: string;
    days?: string;
    time?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [pendingCropSrc, setPendingCropSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleGoogleClick = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await onGoogleSignIn();
    } catch {
      setAuthError('No se pudo conectar Google');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleNextFromRegister = (e: FormEvent) => {
    e.preventDefault();
    const check = validateProfileInput({ name, age });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setStep(3);
  };

  const toggleDay = (day: DayOfWeek) => {
    setTrainingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const selectSocialNetwork = (net: 'instagram' | 'facebook') => {
    if (socialNetwork === net) {
      setSocialNetwork('');
      setSocialHandle('');
    } else {
      setSocialNetwork(net);
    }
  };

  const handleFinish = async (e: FormEvent) => {
    e.preventDefault();
    if (trainingDays.length === 0) {
      setErrors({ days: 'Elige al menos un día' });
      return;
    }
    const timeCheck = validateProfileInput({ name, age, arrivalTime, departureTime });
    if (!timeCheck.valid && timeCheck.errors.time) {
      setErrors({ time: timeCheck.errors.time });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const uid = authUid || `local-${Date.now()}`;
      const cleanHandle = sanitizeSocialHandle(socialNetwork, socialHandle);
      const effectiveNetwork: SocialNetworkType = cleanHandle ? socialNetwork : '';
      const musicLabel = sanitizeText(
        formatFavoriteSongLabel(favoriteSong),
        FIELD_LIMITS.MAX_MUSIC_LEN,
      );
      const profile: UserProfile = {
        uid,
        name: sanitizeText(name, FIELD_LIMITS.MAX_NAME_LEN),
        age: Math.round(Number(age)),
        photoUrl: sanitizeText(photoUrl, FIELD_LIMITS.MAX_PHOTO_LEN),
        whatsapp: sanitizeText(whatsapp, FIELD_LIMITS.MAX_WHATSAPP_LEN),
        instagram: '',
        socialNetwork: effectiveNetwork,
        socialHandle: cleanHandle,
        schedule: deriveScheduleSlot(arrivalTime),
        arrivalTime,
        departureTime,
        trainingDays,
        goal,
        favoriteMusic: musicLabel,
        favoriteSong,
        shareContact,
        onboardingComplete: true,
      };
      await onComplete(profile);
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 1) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col lg:grid lg:grid-cols-2">
        {/* Visual Hero Panel */}
        <div className="relative h-[48vh] lg:h-screen w-full overflow-hidden bg-[#0A0A0A]">
          {!heroError ? (
            <img
              src={BRAND_ASSETS.welcomeHero}
              alt="Atleta en Gimnasio Majanayim Sport"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1A0505] via-black to-[#121212] flex items-center justify-center">
              <BrandCrest size="lg" showWordmark={false} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/20 to-black lg:bg-gradient-to-r lg:from-black/40 lg:via-black/25 lg:to-black" />
          <div className="absolute top-5 left-5">
            <BrandCrest size="md" showWordmark />
          </div>
        </div>

        {/* Action Panel */}
        <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-16 max-w-xl w-full mx-auto lg:justify-center">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-[0.18em] text-[#FFD700] uppercase">
              Gimnasio Majanayim Sport
            </p>
            <h1 className="text-3xl sm:text-5xl font-display font-black tracking-tight text-white leading-tight">
              Tu esfuerzo, tu comunidad
            </h1>
            <p className="text-sm text-[#B3B3B3]">
              Rutinas, progreso, asistencia y compañeros.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full min-h-[52px] bg-[#FF0000] hover:bg-[#E60000] active:scale-[0.99] text-white font-display font-bold text-base rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Comenzar</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>

            {!authUid ? (
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={authLoading}
                className="w-full min-h-[48px] bg-[#121212] hover:bg-[#1C1C1E] border border-white/15 text-white font-medium text-sm rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{authLoading ? 'Conectando...' : 'Entrar con Google'}</span>
              </button>
            ) : (
              <p className="text-xs text-center text-[#FFD700] pt-1">
                Conectado: {authEmail || 'Cuenta Google'}
              </p>
            )}
            {authError && (
              <p className="text-xs text-center text-[#FF0000]" role="alert">
                {authError}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top Progress Bar */}
      <header className="sticky top-0 z-20 bg-black/90 backdrop-blur-md border-b border-white/10 px-5 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStep(step === 2 ? 1 : 2)}
            aria-label="Volver"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#121212] border border-white/10 flex items-center justify-center text-white hover:bg-[#1C1C1E] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <div className="flex justify-between text-xs text-[#B3B3B3] mb-1.5">
              <span>{step === 2 ? 'Paso 1 · Registro' : 'Paso 2 · Preferencias'}</span>
              <span className="tabular-nums">{step - 1}/2</span>
            </div>
            <div className="h-1.5 bg-[#1C1C1E] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#FF0000] transition-all duration-200"
                style={{ width: step === 2 ? '50%' : '100%' }}
              />
            </div>
          </div>
          <BrandCrest size="sm" showWordmark={false} />
        </div>
      </header>

      <main className="flex-1 px-5 py-6 max-w-lg w-full mx-auto">
        {step === 2 ? (
          <form onSubmit={handleNextFromRegister} noValidate className="space-y-6">
            <div>
              <h1 className="text-2xl font-display font-bold">Crea tu perfil</h1>
              <p className="text-sm text-[#B3B3B3] mt-1">Datos esenciales del atleta</p>
            </div>

            {!authUid && (
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={authLoading}
                className="w-full min-h-[44px] bg-[#121212] hover:bg-[#1C1C1E] border border-white/15 rounded-xl text-sm font-medium text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{authLoading ? 'Conectando...' : 'Sincronizar con Google'}</span>
              </button>
            )}

            {/* Avatar Selector */}
            <div className="space-y-3">
              <span className="text-xs font-medium text-[#B3B3B3] block">
                Foto de perfil (1:1 opcional)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFilePick}
                className="hidden"
                aria-label="Seleccionar foto desde galería"
              />
              <div className="flex items-center gap-4">
                <MemberAvatar src={photoUrl} name={name || 'M'} size="lg" goldRing />
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#121212] hover:bg-[#1C1C1E] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#FF0000]" aria-hidden="true" />
                    <span>Subir de galería</span>
                  </button>
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPhotoUrl(preset.url)}
                      aria-label={`Elegir ${preset.label}`}
                      className={`w-11 h-11 rounded-full overflow-hidden border-2 transition-transform cursor-pointer ${
                        photoUrl === preset.url
                          ? 'border-[#FF0000] scale-105'
                          : 'border-white/15 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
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
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium mb-1.5">
                  Nombre completo
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.MAX_NAME_LEN}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Carlos Méndez"
                  className="w-full min-h-[48px] bg-[#121212] border border-white/15 focus:border-[#FF0000] rounded-xl px-4 text-white outline-none"
                />
                {errors.name && (
                  <p className="text-xs text-[#FF0000] mt-1" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-age" className="block text-sm font-medium mb-1.5">
                  Edad
                </label>
                <input
                  id="reg-age"
                  type="number"
                  required
                  min={FIELD_LIMITS.MIN_AGE}
                  max={FIELD_LIMITS.MAX_AGE}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="25"
                  className="w-full min-h-[48px] bg-[#121212] border border-white/15 focus:border-[#FF0000] rounded-xl px-4 text-white tabular-nums outline-none"
                />
                {errors.age && (
                  <p className="text-xs text-[#FF0000] mt-1" role="alert">
                    {errors.age}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reg-wa" className="block text-sm font-medium mb-1.5">
                  WhatsApp opcional
                </label>
                <input
                  id="reg-wa"
                  type="tel"
                  maxLength={FIELD_LIMITS.MAX_WHATSAPP_LEN}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+52 55 1234 5678"
                  className="w-full min-h-[48px] bg-[#121212] border border-white/15 focus:border-[#FF0000] rounded-xl px-4 text-white tabular-nums outline-none"
                />
              </div>

              {/* Mutually Exclusive Social Network */}
              <div className="space-y-2.5">
                <span className="block text-sm font-medium">
                  Una red social opcional
                </span>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Elegir red social">
                  <button
                    type="button"
                    onClick={() => selectSocialNetwork('instagram')}
                    aria-pressed={socialNetwork === 'instagram'}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      socialNetwork === 'instagram'
                        ? 'bg-[#FF0000] border-[#FF0000] text-white'
                        : 'bg-[#121212] border-white/10 text-[#B3B3B3] hover:text-white'
                    }`}
                  >
                    Instagram
                  </button>
                  <button
                    type="button"
                    onClick={() => selectSocialNetwork('facebook')}
                    aria-pressed={socialNetwork === 'facebook'}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      socialNetwork === 'facebook'
                        ? 'bg-[#FF0000] border-[#FF0000] text-white'
                        : 'bg-[#121212] border-white/10 text-[#B3B3B3] hover:text-white'
                    }`}
                  >
                    Facebook
                  </button>
                </div>

                {socialNetwork !== '' && (
                  <div>
                    <label htmlFor="reg-social" className="sr-only">
                      Usuario de {socialNetwork === 'instagram' ? 'Instagram' : 'Facebook'}
                    </label>
                    <input
                      id="reg-social"
                      type="text"
                      maxLength={FIELD_LIMITS.MAX_SOCIAL_HANDLE_LEN}
                      value={socialHandle}
                      onChange={(e) => setSocialHandle(e.target.value)}
                      placeholder={
                        socialNetwork === 'instagram' ? '@usuario' : 'Nombre en Facebook'
                      }
                      className="w-full min-h-[48px] bg-[#121212] border border-white/15 focus:border-[#FF0000] rounded-xl px-4 text-white outline-none"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#B3B3B3] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={shareContact}
                  onChange={(e) => setShareContact(e.target.checked)}
                  className="w-4 h-4 accent-[#FF0000]"
                />
                <span>Mostrar contacto en comunidad</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] bg-[#FF0000] hover:bg-[#E60000] text-white font-display font-bold rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Continuar</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleFinish} className="space-y-6">
            <div>
              <h1 className="text-2xl font-display font-bold">Tus preferencias</h1>
              <p className="text-sm text-[#B3B3B3] mt-1">Conecta con tu horario</p>
            </div>

            {/* Training days */}
            <div className="space-y-2.5">
              <span className="text-sm font-medium block">Días de entrenamiento</span>
              <div className="grid grid-cols-7 gap-1.5">
                {DAYS_ORDER.map((day) => {
                  const active = trainingDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFD700] border-[#FFD700] text-black'
                          : 'bg-[#121212] border-white/10 text-[#B3B3B3] hover:text-white'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              {errors.days && (
                <p className="text-xs text-[#FF0000]" role="alert">
                  {errors.days}
                </p>
              )}
            </div>

            {/* Arrival & Departure Time */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">Horario habitual</span>
                <span className="text-xs text-[#FFD700] tabular-nums">
                  {formatTrainingSchedule(trainingDays, arrivalTime, departureTime)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-arrival" className="block text-xs text-[#B3B3B3] mb-1">
                    Hora de llegada
                  </label>
                  <input
                    id="reg-arrival"
                    type="time"
                    value={arrivalTime}
                    onChange={(e) => setArrivalTime(e.target.value)}
                    className="w-full min-h-[46px] bg-[#121212] border border-white/15 focus:border-[#FF0000] rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-departure" className="block text-xs text-[#B3B3B3] mb-1">
                    Hora de salida
                  </label>
                  <input
                    id="reg-departure"
                    type="time"
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                    className="w-full min-h-[46px] bg-[#121212] border border-white/15 focus:border-[#FF0000] rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                  />
                </div>
              </div>
              {errors.time && (
                <p className="text-xs text-[#FF0000]" role="alert">
                  {errors.time}
                </p>
              )}
            </div>

            {/* Goal */}
            <div className="space-y-2.5">
              <span className="text-sm font-medium block">Objetivo fitness</span>
              <div className="grid grid-cols-2 gap-2.5">
                {GOAL_OPTIONS.map((g) => {
                  const active = goal === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGoal(g)}
                      className={`min-h-[46px] px-4 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FF0000] border-[#FF0000] text-white'
                          : 'bg-[#121212] border-white/10 text-white hover:border-white/25'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Favorite Song Picker */}
            <MusicPicker value={favoriteSong} onChange={setFavoriteSong} />

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[52px] bg-[#FF0000] hover:bg-[#E60000] text-white font-display font-bold rounded-2xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
              <span>{submitting ? 'Guardando...' : 'Finalizar'}</span>
            </button>
          </form>
        )}
      </main>

      <PhotoCropperModal
        imageSrc={pendingCropSrc}
        onCancel={closeCropper}
        onConfirm={(croppedDataUrl) => {
          setPhotoUrl(croppedDataUrl);
          closeCropper();
        }}
      />

      {(authLoading || submitting) && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6">
          <BrandLoader
            label={authLoading ? 'Conectando con Google...' : 'Preparando tu espacio...'}
          />
        </div>
      )}
    </div>
  );
}
