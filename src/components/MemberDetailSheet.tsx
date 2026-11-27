import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Music,
  Pause,
  Play,
  Target,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CommunityMember, ConnectionRelation } from '../types/gym';
import {
  formatDurationCompact,
  formatFavoriteSongLabel,
  formatTrainingSchedule,
  getConnectionViewState,
  parseSongParts,
} from '../utils/gymLogic';
import { findSongPreviewUrl } from '../services/musicSearch';
import { BrandLoader } from './BrandCrest';
import { MemberAvatar } from './MemberAvatar';

interface MemberDetailSheetProps {
  member: CommunityMember | null;
  currentUid: string;
  isFollowing: boolean;
  followersCount: number;
  connectionsCount: number;
  connection?: ConnectionRelation;
  onClose: () => void;
  onToggleFollow: (member: CommunityMember) => Promise<void>;
  onSendConnection: (member: CommunityMember) => Promise<void>;
  onAcceptConnection: (connectionId: string) => Promise<void>;
  onRejectOrRemoveConnection: (connectionId: string) => Promise<void>;
}

export function MemberDetailSheet({
  member,
  currentUid,
  isFollowing,
  followersCount,
  connectionsCount,
  connection,
  onClose,
  onToggleFollow,
  onSendConnection,
  onAcceptConnection,
  onRejectOrRemoveConnection,
}: MemberDetailSheetProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(30);
  const [audioError, setAudioError] = useState(false);

  const songParts = member ? parseSongParts(member.favoriteSong, member.favoriteMusic) : null;
  const directPreviewUrl = member?.favoriteSong?.previewUrl;

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentSec(0);
    setDurationSec(30);
    setAudioError(false);

    if (!member || !songParts?.title) {
      setPreviewUrl(null);
      setPreviewLoading(false);
      return;
    }

    if (directPreviewUrl && directPreviewUrl.startsWith('https://')) {
      setPreviewUrl(directPreviewUrl);
      setPreviewLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setPreviewUrl(null);
    setPreviewLoading(true);

    findSongPreviewUrl(
      {
        title: songParts.title,
        artist: songParts.artist,
        previewUrl: directPreviewUrl,
      },
      controller.signal,
    ).then((url) => {
      if (cancelled) return;
      setPreviewUrl(url);
      setPreviewLoading(false);
    });

    return () => {
      cancelled = true;
      controller.abort();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [member?.uid, songParts?.title, songParts?.artist, directPreviewUrl]);

  if (!member) return null;

  const scheduleLabel = formatTrainingSchedule(
    member.trainingDays,
    member.arrivalTime,
    member.departureTime,
    member.schedule,
  );
  const songTitle = member.favoriteSong?.title?.trim() || songParts?.title || '';
  const songArtist = member.favoriteSong?.artist?.trim() || songParts?.artist || '';
  const fallbackMusic = formatFavoriteSongLabel(member.favoriteSong, member.favoriteMusic);

  const socialNetwork = member.socialNetwork;
  const socialHandle = member.socialHandle?.trim() || '';
  const socialLabel =
    socialNetwork === 'instagram'
      ? 'Instagram'
      : socialNetwork === 'facebook'
        ? 'Facebook'
        : '';

  const connState = getConnectionViewState(connection, currentUid);
  const progressPct =
    durationSec > 0 ? Math.min(100, Math.round((currentSec / durationSec) * 100)) : 0;

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !previewUrl) return;
    setAudioError(false);

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioError(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-sheet-title"
    >
      <div className="w-full sm:max-w-md bg-[#121212] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        {/* 1. Fotografía y nombre */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <MemberAvatar
              src={member.photoUrl}
              name={member.name}
              size="lg"
              goldRing
            />
            <div className="min-w-0">
              <h2
                id="member-sheet-title"
                className="text-xl font-display font-bold text-white truncate"
              >
                {member.name}
                {member.age ? `, ${member.age}` : ''}
              </h2>
              {member.isDemo && (
                <p className="text-xs text-[#B3B3B3] mt-0.5">
                  Perfil demostrativo
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar perfil"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1C1C1E] flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {member.bio && (
          <p className="text-sm text-[#B3B3B3] leading-relaxed">{member.bio}</p>
        )}

        {/* Social Stats: Seguidores y Amigos conectados */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#1C1C1E] border border-white/10 rounded-xl py-2.5 px-3 flex items-center justify-between">
            <span className="text-xs text-[#B3B3B3]">Seguidores</span>
            <span
              data-testid="member-followers-count"
              className="text-sm font-display font-extrabold text-white tabular-nums"
            >
              {followersCount}
            </span>
          </div>
          <div className="bg-[#1C1C1E] border border-white/10 rounded-xl py-2.5 px-3 flex items-center justify-between">
            <span className="text-xs text-[#B3B3B3]">Amigos</span>
            <span
              data-testid="member-friends-count"
              className="text-sm font-display font-extrabold text-[#FFD700] tabular-nums"
            >
              {connectionsCount}
            </span>
          </div>
        </div>

        {/* Ordered Visual Info: 2. Objetivo -> 3. Horario -> 4. Música -> 5. WhatsApp -> 6. Red social */}
        <div className="space-y-3 border-t border-white/10 pt-4">
          {/* 2. Objetivo fitness */}
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-[#B3B3B3] flex items-center gap-1.5 shrink-0">
              <Target className="w-4 h-4 text-[#FF0000]" aria-hidden="true" />
              <span>Objetivo</span>
            </span>
            <span className="text-white font-semibold">{member.goal}</span>
          </div>

          {/* 3. Horario habitual */}
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-[#B3B3B3] flex items-center gap-1.5 shrink-0">
              <Clock className="w-4 h-4 text-[#FFD700]" aria-hidden="true" />
              <span>Horario habitual</span>
            </span>
            <span className="text-white font-medium text-right tabular-nums">
              {scheduleLabel}
            </span>
          </div>

          {/* 4. Música favorita + avance de audio */}
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#B3B3B3] flex items-center gap-1.5 shrink-0">
                <Music className="w-4 h-4 text-[#FFD700]" aria-hidden="true" />
                <span>Música favorita</span>
              </span>
              {songTitle ? (
                <div className="flex items-center gap-2 min-w-0 justify-end">
                  {member.favoriteSong?.artworkUrl && (
                    <img
                      src={member.favoriteSong.artworkUrl}
                      alt={songTitle}
                      className="w-7 h-7 rounded object-cover shrink-0 bg-black"
                    />
                  )}
                  <div className="text-right min-w-0">
                    <p className="text-white font-medium truncate">{songTitle}</p>
                    {songArtist && (
                      <p className="text-xs text-[#B3B3B3] truncate">{songArtist}</p>
                    )}
                  </div>
                </div>
              ) : (
                <span className="text-[#B3B3B3] text-xs text-right truncate">
                  {fallbackMusic || 'Sin canción'}
                </span>
              )}
            </div>

            {songTitle && (
              <div className="bg-[#1C1C1E] border border-white/10 rounded-xl p-2.5 flex items-center gap-3">
                <audio
                  ref={audioRef}
                  src={previewUrl ?? undefined}
                  preload="none"
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0) {
                      setDurationSec(Math.round(dur));
                    }
                  }}
                  onTimeUpdate={(e) => {
                    setCurrentSec(Math.floor(e.currentTarget.currentTime));
                  }}
                  onEnded={() => {
                    setIsPlaying(false);
                    setCurrentSec(0);
                  }}
                  onError={() => {
                    setIsPlaying(false);
                    setAudioError(true);
                  }}
                />

                {previewLoading ? (
                  <div className="px-1 py-1">
                    <BrandLoader size="xs" label="Buscando avance..." />
                  </div>
                ) : previewUrl && !audioError ? (
                  <>
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={isPlaying ? 'Pausar avance' : 'Escuchar avance'}
                      className="min-w-[40px] min-h-[40px] rounded-lg bg-[#FF0000] hover:bg-[#E60000] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#B3B3B3]">
                        <span>{isPlaying ? 'Reproduciendo avance' : 'Escuchar avance'}</span>
                        <span className="tabular-nums">
                          {formatDurationCompact(currentSec)} / {formatDurationCompact(durationSec)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-black overflow-hidden">
                        <div
                          className="h-full bg-[#FFD700] transition-[width] duration-150"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[#B3B3B3] px-1 py-1">Sin vista previa</p>
                )}
              </div>
            )}
          </div>

          {/* 5. WhatsApp (textual only, if public) */}
          {member.whatsapp.trim() && (
            <div className="flex items-center justify-between gap-3 text-sm border-t border-white/10 pt-3">
              <span className="text-[#B3B3B3]">WhatsApp</span>
              <span className="text-white font-medium tabular-nums select-all">
                {member.whatsapp}
              </span>
            </div>
          )}

          {/* 6. Instagram o Facebook (textual only, if public) */}
          {socialLabel && socialHandle && (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#B3B3B3]">{socialLabel}</span>
              <span className="text-white font-medium select-all truncate">
                {socialHandle}
              </span>
            </div>
          )}
        </div>

        {/* 7. Acciones: Seguir y Conectar (independientes) */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => onToggleFollow(member)}
            className={`min-h-[48px] px-3 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              isFollowing
                ? 'bg-[#1C1C1E] hover:bg-[#262629] border border-white/20 text-white'
                : 'bg-[#FF0000] hover:bg-[#E60000] text-white'
            }`}
          >
            {isFollowing ? (
              <>
                <UserCheck className="w-4 h-4 text-[#FFD700]" aria-hidden="true" />
                <span>Siguiendo</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Seguir</span>
              </>
            )}
          </button>

          {connState === 'none' && (
            <button
              type="button"
              onClick={() => onSendConnection(member)}
              className="min-h-[48px] px-3 rounded-xl bg-white hover:bg-neutral-200 text-black font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Conectar</span>
            </button>
          )}

          {connState === 'sent' && connection && (
            <button
              type="button"
              onClick={() => onRejectOrRemoveConnection(connection.id)}
              className="min-h-[48px] px-3 rounded-xl bg-[#1C1C1E] hover:bg-[#262629] border border-white/15 text-[#B3B3B3] hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Solicitud enviada</span>
            </button>
          )}

          {connState === 'connected' && connection && (
            <button
              type="button"
              onClick={() => onRejectOrRemoveConnection(connection.id)}
              className="min-h-[48px] px-3 rounded-xl bg-[#1A1605] border border-[#FFD700]/50 text-[#FFD700] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Conectados</span>
            </button>
          )}

          {connState === 'incoming' && connection && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAcceptConnection(connection.id)}
                className="flex-1 min-h-[48px] px-2 rounded-xl bg-[#FFD700] hover:bg-yellow-300 text-black font-display font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Aceptar</span>
              </button>
              <button
                type="button"
                onClick={() => onRejectOrRemoveConnection(connection.id)}
                aria-label="Rechazar solicitud"
                className="min-w-[44px] min-h-[48px] rounded-xl bg-[#1C1C1E] hover:bg-[#262629] border border-white/15 text-[#B3B3B3] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
