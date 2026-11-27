import { useState } from 'react';
import { ChevronRight, Search, Users } from 'lucide-react';
import {
  CommunityMember,
  ConnectionRelation,
  FitnessGoal,
  FollowRelation,
  GOAL_OPTIONS,
  SCHEDULE_OPTIONS,
  ScheduleSlot,
  UserProfile,
} from '../types/gym';
import {
  buildConnectionId,
  filterCommunityMembers,
  formatFavoriteSongLabel,
  formatTrainingSchedule,
  getConnectionViewState,
  schedulesOverlap,
} from '../utils/gymLogic';
import { BrandCrest } from './BrandCrest';
import { MemberAvatar } from './MemberAvatar';
import { RelationsTab } from './SocialRelationsSheet';

interface CommunityViewProps {
  currentUser: UserProfile;
  members: CommunityMember[];
  follows: FollowRelation[];
  connections: ConnectionRelation[];
  onSelectMember: (member: CommunityMember) => void;
  onOpenRelations: (tab: RelationsTab) => void;
}

export function CommunityView({
  currentUser,
  members,
  follows,
  connections,
  onSelectMember,
  onOpenRelations,
}: CommunityViewProps) {
  const [query, setQuery] = useState('');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleSlot | 'Todos'>('Todos');
  const [goalFilter, setGoalFilter] = useState<FitnessGoal | 'Todos'>('Todos');

  const visibleMembers = filterCommunityMembers(
    members.filter((m) => m.uid !== currentUser.uid),
    {
      schedule: scheduleFilter,
      goal: goalFilter,
      query,
      preferredSchedule: currentUser.schedule,
    },
  );

  const otherMembersCount = members.filter((m) => m.uid !== currentUser.uid).length;
  const followersCount = follows.filter((f) => f.targetUid === currentUser.uid).length;
  const followingCount = follows.filter((f) => f.followerUid === currentUser.uid).length;
  const connectedCount = connections.filter((c) => c.status === 'accepted').length;
  const pendingIncoming = connections.filter(
    (c) => c.status === 'pending' && c.recipientUid === currentUser.uid,
  ).length;

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="lg:hidden">
            <BrandCrest size="sm" showWordmark={false} />
          </div>
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-display font-extrabold text-white leading-tight">
              Comunidad Majanayim
            </h1>
            <p className="text-xs text-[#B3B3B3]">
              Descubre horarios, música y metas
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenRelations(pendingIncoming > 0 ? 'conexiones' : 'seguidos')}
          className="min-h-[42px] px-3 rounded-xl bg-[#121212] hover:bg-[#1C1C1E] border border-white/10 text-xs font-semibold text-white flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Users className="w-4 h-4 text-[#FFD700]" aria-hidden="true" />
          <span className="tabular-nums">
            {pendingIncoming > 0
              ? `Solicitudes (${pendingIncoming})`
              : `Red (${connectedCount})`}
          </span>
        </button>
      </header>

      {/* Quick Relationship Counters */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onOpenRelations('seguidores')}
          className="bg-[#121212] hover:bg-[#18181B] border border-white/10 rounded-xl py-2.5 px-3 text-center cursor-pointer"
        >
          <p className="text-base font-display font-extrabold text-white tabular-nums">
            {followersCount}
          </p>
          <p className="text-[11px] text-[#B3B3B3]">Seguidores</p>
        </button>
        <button
          type="button"
          onClick={() => onOpenRelations('seguidos')}
          className="bg-[#121212] hover:bg-[#18181B] border border-white/10 rounded-xl py-2.5 px-3 text-center cursor-pointer"
        >
          <p className="text-base font-display font-extrabold text-white tabular-nums">
            {followingCount}
          </p>
          <p className="text-[11px] text-[#B3B3B3]">Seguidos</p>
        </button>
        <button
          type="button"
          onClick={() => onOpenRelations('conexiones')}
          className="bg-[#121212] hover:bg-[#18181B] border border-white/10 rounded-xl py-2.5 px-3 text-center cursor-pointer"
        >
          <p className="text-base font-display font-extrabold text-[#FFD700] tabular-nums">
            {connectedCount}
          </p>
          <p className="text-[11px] text-[#B3B3B3]">Conexiones</p>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          className="w-4 h-4 text-[#B3B3B3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <label htmlFor="community-search" className="sr-only">
          Buscar nombre, canción o artista
        </label>
        <input
          id="community-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar nombre, canción o artista"
          className="w-full min-h-[46px] bg-[#121212] border border-white/10 focus:border-[#FF0000] rounded-xl pl-11 pr-4 text-sm text-white outline-none"
        />
      </div>

      {/* Interactive Filter Tabs */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['Todos', ...SCHEDULE_OPTIONS.map((o) => o.value)] as const).map((slot) => {
            const active = scheduleFilter === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => setScheduleFilter(slot)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF0000] text-white'
                    : 'bg-[#121212] text-[#B3B3B3] border border-white/10 hover:text-white'
                }`}
              >
                {slot}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['Todos', ...GOAL_OPTIONS] as const).map((g) => {
            const active = goalFilter === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGoalFilter(g)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFD700] text-black font-semibold'
                    : 'bg-[#121212] text-[#B3B3B3] border border-white/10 hover:text-white'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {/* Member Cards Grid */}
      {visibleMembers.length === 0 ? (
        <div className="bg-[#121212] border border-white/10 rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-white">
            {otherMembersCount === 0 ? 'Aún no hay otros atletas' : 'Sin coincidencias'}
          </p>
          <p className="text-xs text-[#B3B3B3]">
            {otherMembersCount === 0
              ? 'Cuando nuevos usuarios se registren aparecerán aquí.'
              : 'Prueba otro horario u objetivo'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleMembers.map((member) => {
            const sameSchedule = schedulesOverlap(currentUser, member);
            const isFollowing = follows.some(
              (f) => f.followerUid === currentUser.uid && f.targetUid === member.uid,
            );
            const connId = buildConnectionId(currentUser.uid, member.uid);
            const connState = getConnectionViewState(
              connections.find((c) => c.id === connId),
              currentUser.uid,
            );
            const relationLabel =
              connState === 'connected'
                ? 'Conectados'
                : connState === 'incoming'
                  ? 'Solicitud'
                  : isFollowing
                    ? 'Siguiendo'
                    : '';
            const scheduleText = formatTrainingSchedule(
              member.trainingDays,
              member.arrivalTime,
              member.departureTime,
              member.schedule,
            );
            const songLabel = formatFavoriteSongLabel(
              member.favoriteSong,
              member.favoriteMusic,
            );

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onSelectMember(member)}
                className="bg-[#121212] hover:bg-[#18181B] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer min-h-[84px]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <MemberAvatar
                    src={member.photoUrl}
                    name={member.name}
                    size="md"
                    goldRing={sameSchedule}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-sm font-display font-bold text-white truncate">
                        {member.name}
                        {member.age ? `, ${member.age}` : ''}
                      </p>
                      {member.isDemo && (
                        <span className="text-[11px] text-[#B3B3B3] shrink-0">
                          · Demo
                        </span>
                      )}
                      {relationLabel && (
                        <span className="text-[11px] text-[#FFD700] font-semibold shrink-0">
                          · {relationLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#B3B3B3] truncate tabular-nums">
                      {member.goal} · {scheduleText}
                    </p>
                    {member.bio && (
                      <p className="text-xs text-white/75 truncate">{member.bio}</p>
                    )}
                    {songLabel && (
                      <p className="text-xs text-[#FFD700]/90 truncate">
                        {songLabel}
                      </p>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#B3B3B3] shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
