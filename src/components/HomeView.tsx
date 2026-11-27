import { CheckCircle2, ChevronRight, Play } from 'lucide-react';
import {
  AttendanceRecord,
  CommunityMember,
  Routine,
  UserProfile,
  WorkoutLog,
} from '../types/gym';
import {
  calculateAttendanceStreak,
  filterCommunityMembers,
  formatTimeRange12h,
  formatTrainingSchedule,
  getTodayDayOfWeek,
  schedulesOverlap,
} from '../utils/gymLogic';
import { BrandCrest } from './BrandCrest';
import { MemberAvatar } from './MemberAvatar';
import { MuscleDiagram } from './MuscleDiagram';

interface HomeViewProps {
  profile: UserProfile;
  routines: Routine[];
  workouts: WorkoutLog[];
  attendance: AttendanceRecord[];
  communityMembers: CommunityMember[];
  onStartWorkout: (routine: Routine) => void;
  onCheckInAttendance: () => Promise<void>;
  onSelectMember: (member: CommunityMember) => void;
  onOpenCommunity: () => void;
  onOpenRoutines: () => void;
}

export function HomeView({
  profile,
  routines,
  workouts,
  attendance,
  communityMembers,
  onStartWorkout,
  onCheckInAttendance,
  onSelectMember,
  onOpenCommunity,
  onOpenRoutines,
}: HomeViewProps) {
  const todayDay = getTodayDayOfWeek();
  const todayRoutine =
    routines.find((r) => r.dayOfWeek === todayDay) ?? routines[0] ?? null;

  const { streakDays, totalDays, checkedInToday } = calculateAttendanceStreak(attendance);

  const featuredMembers = filterCommunityMembers(
    communityMembers.filter((m) => m.uid !== profile.uid),
    { preferredSchedule: profile.schedule },
  ).slice(0, 3);

  const firstName = profile.name.split(' ')[0] || profile.name;
  const userTimeRange = formatTimeRange12h(profile.arrivalTime, profile.departureTime);

  return (
    <div className="space-y-6">
      {/* 1. Logo y saludo */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="lg:hidden">
            <BrandCrest size="sm" showWordmark={false} />
          </div>
          <div>
            <p className="text-xs text-[#B3B3B3] tabular-nums">
              {todayDay} · {userTimeRange || profile.schedule}
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
              Hola, {firstName}
            </h1>
          </div>
        </div>
        <MemberAvatar src={profile.photoUrl} name={profile.name} size="md" goldRing />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Column: Today's Routine + Attendance */}
        <div className="lg:col-span-7 space-y-4">
          {/* 2. Rutina de hoy + 3. Botón Comenzar entrenamiento */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#FFD700]">Rutina de hoy</p>
                <h2 className="text-xl font-display font-bold text-white mt-0.5">
                  {todayRoutine ? todayRoutine.name : 'Sin rutina hoy'}
                </h2>
                {todayRoutine && (
                  <p className="text-xs text-[#B3B3B3] mt-1 tabular-nums">
                    {todayRoutine.split} · {todayRoutine.exercises.length} ejercicios
                  </p>
                )}
              </div>
              {todayRoutine?.exercises[0] && (
                <MuscleDiagram muscleGroup={todayRoutine.exercises[0].muscleGroup} />
              )}
            </div>

            {todayRoutine ? (
              <button
                type="button"
                onClick={() => onStartWorkout(todayRoutine)}
                className="w-full min-h-[52px] bg-[#FF0000] hover:bg-[#E60000] active:scale-[0.99] text-white font-display font-bold text-base rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>Comenzar entrenamiento</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenRoutines}
                className="w-full min-h-[52px] bg-[#FF0000] hover:bg-[#E60000] text-white font-display font-bold text-base rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Elegir rutina</span>
              </button>
            )}
          </section>

          {/* 4. Acceso Registrar asistencia */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-display font-bold text-white">
                {checkedInToday ? 'Asistencia registrada hoy' : 'Asistencia al gimnasio'}
              </h2>
              <p className="text-xs text-[#B3B3B3] mt-0.5 tabular-nums">
                Racha actual: {streakDays} {streakDays === 1 ? 'día' : 'días'}
              </p>
            </div>
            <button
              type="button"
              onClick={onCheckInAttendance}
              disabled={checkedInToday}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors shrink-0 ${
                checkedInToday
                  ? 'bg-[#1C1C1E] text-[#FFD700] border border-[#FFD700]/40 cursor-default'
                  : 'bg-white text-black hover:bg-neutral-200 cursor-pointer'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{checkedInToday ? 'Registrada' : 'Registrar asistencia'}</span>
            </button>
          </section>

          {/* 5. Resumen de actividad */}
          <section className="bg-[#121212] border border-white/10 rounded-2xl p-5">
            <h2 className="text-sm font-display font-bold text-white mb-4">
              Resumen de actividad
            </h2>
            <div className="grid grid-cols-3 divide-x divide-white/10 text-center">
              <div className="px-2">
                <p className="text-2xl font-display font-extrabold text-white tabular-nums">
                  {workouts.length}
                </p>
                <p className="text-xs text-[#B3B3B3] mt-1">Sesiones</p>
              </div>
              <div className="px-2">
                <p className="text-2xl font-display font-extrabold text-white tabular-nums">
                  {totalDays}
                </p>
                <p className="text-xs text-[#B3B3B3] mt-1">Asistencias</p>
              </div>
              <div className="px-2">
                <p className="text-2xl font-display font-extrabold text-[#FFD700] tabular-nums">
                  {streakDays}
                </p>
                <p className="text-xs text-[#B3B3B3] mt-1">Racha</p>
              </div>
            </div>
          </section>
        </div>

        {/* Secondary Column: Featured Community Members */}
        <section className="lg:col-span-5 bg-[#121212] border border-white/10 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-display font-bold text-white">
              Comunidad activa
            </h2>
            <button
              type="button"
              onClick={onOpenCommunity}
              className="min-h-[44px] px-2 text-xs font-semibold text-[#FF0000] hover:text-[#E60000] flex items-center gap-1 cursor-pointer"
            >
              <span>Ver todos</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {featuredMembers.length === 0 ? (
            <div className="py-6 text-center space-y-1.5">
              <p className="text-sm font-medium text-white">Sin otros atletas aún</p>
              <p className="text-xs text-[#B3B3B3]">
                Cuando nuevos usuarios se registren aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {featuredMembers.map((member) => {
                const overlap = schedulesOverlap(profile, member);
                const sched = formatTrainingSchedule(
                  member.trainingDays,
                  member.arrivalTime,
                  member.departureTime,
                  member.schedule,
                );
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onSelectMember(member)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] rounded-xl px-2 -mx-2 transition-colors cursor-pointer min-h-[60px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MemberAvatar
                        src={member.photoUrl}
                        name={member.name}
                        size="md"
                        goldRing={overlap}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {member.name}
                          {member.age ? `, ${member.age}` : ''}
                          {member.isDemo && (
                            <span className="text-[11px] font-normal text-[#B3B3B3]">
                              {' · Perfil demo'}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#B3B3B3] truncate tabular-nums">
                          {member.goal} · {sched}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#B3B3B3] shrink-0" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
