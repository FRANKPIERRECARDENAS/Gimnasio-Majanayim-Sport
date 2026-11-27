import { useState } from 'react';
import { Check, UserCheck, UserMinus, Users, X } from 'lucide-react';
import {
  CommunityMember,
  ConnectionRelation,
  FollowRelation,
} from '../types/gym';
import { MemberAvatar } from './MemberAvatar';

export type RelationsTab = 'seguidores' | 'seguidos' | 'conexiones';

interface SocialRelationsSheetProps {
  open: boolean;
  initialTab: RelationsTab;
  currentUid: string;
  follows: FollowRelation[];
  connections: ConnectionRelation[];
  communityMembers: CommunityMember[];
  onClose: () => void;
  onSelectMember: (member: CommunityMember) => void;
  onUnfollow: (targetUid: string) => Promise<void>;
  onAcceptConnection: (connectionId: string) => Promise<void>;
  onRejectOrRemoveConnection: (connectionId: string) => Promise<void>;
}

export function SocialRelationsSheet({
  open,
  initialTab,
  currentUid,
  follows,
  connections,
  communityMembers,
  onClose,
  onSelectMember,
  onUnfollow,
  onAcceptConnection,
  onRejectOrRemoveConnection,
}: SocialRelationsSheetProps) {
  const [tab, setTab] = useState<RelationsTab>(initialTab);

  if (!open) return null;

  const followers = follows.filter((f) => f.targetUid === currentUid);
  const following = follows.filter((f) => f.followerUid === currentUid);
  const incomingRequests = connections.filter(
    (c) => c.status === 'pending' && c.recipientUid === currentUid,
  );
  const acceptedConnections = connections.filter((c) => c.status === 'accepted');
  const sentRequests = connections.filter(
    (c) => c.status === 'pending' && c.requesterUid === currentUid,
  );

  const findMember = (uid: string) => communityMembers.find((m) => m.uid === uid);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="relations-sheet-title"
    >
      <div className="w-full sm:max-w-md bg-[#121212] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <h2 id="relations-sheet-title" className="text-lg font-display font-bold text-white">
            Mi comunidad
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar red"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1C1C1E] flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Tab Switch */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-black border border-white/10 rounded-xl" role="tablist">
          {(
            [
              { id: 'seguidores', label: `Seguidores (${followers.length})` },
              { id: 'seguidos', label: `Seguidos (${following.length})` },
              {
                id: 'conexiones',
                label: `Conexiones (${acceptedConnections.length})`,
              },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer truncate ${
                  active ? 'bg-[#FF0000] text-white' : 'text-[#B3B3B3] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {tab === 'seguidores' && (
            <>
              {followers.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Users className="w-7 h-7 text-[#B3B3B3] mx-auto" aria-hidden="true" />
                  <p className="text-xs text-[#B3B3B3]">Sin seguidores todavía</p>
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {followers.map((f) => {
                    const member = findMember(f.followerUid);
                    return (
                      <div
                        key={f.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (member) {
                              onClose();
                              onSelectMember(member);
                            }
                          }}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <MemberAvatar
                            src={member?.photoUrl ?? ''}
                            name={f.followerName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {f.followerName}
                            </p>
                            {member && (
                              <p className="text-xs text-[#B3B3B3] truncate">{member.goal}</p>
                            )}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'seguidos' && (
            <>
              {following.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Users className="w-7 h-7 text-[#B3B3B3] mx-auto" aria-hidden="true" />
                  <p className="text-xs text-[#B3B3B3]">No sigues a nadie</p>
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {following.map((f) => {
                    const member = findMember(f.targetUid);
                    return (
                      <div
                        key={f.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (member) {
                              onClose();
                              onSelectMember(member);
                            }
                          }}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <MemberAvatar
                            src={member?.photoUrl ?? ''}
                            name={f.targetName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {f.targetName}
                            </p>
                            {member && (
                              <p className="text-xs text-[#B3B3B3] truncate">{member.goal}</p>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUnfollow(f.targetUid)}
                          className="min-h-[38px] px-3 rounded-xl bg-[#1C1C1E] hover:bg-[#262629] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Siguiendo</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'conexiones' && (
            <div className="space-y-4">
              {incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#FFD700]">
                    Solicitudes recibidas
                  </p>
                  <div className="space-y-2">
                    {incomingRequests.map((req) => {
                      const member = findMember(req.requesterUid);
                      return (
                        <div
                          key={req.id}
                          className="bg-black border border-[#FFD700]/30 rounded-xl p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <MemberAvatar
                              src={member?.photoUrl ?? ''}
                              name={req.requesterName}
                              size="sm"
                            />
                            <p className="text-sm font-semibold text-white truncate">
                              {req.requesterName}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onAcceptConnection(req.id)}
                              className="min-h-[38px] px-3 rounded-lg bg-[#FF0000] hover:bg-[#E60000] text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Aceptar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectOrRemoveConnection(req.id)}
                              aria-label={`Rechazar ${req.requesterName}`}
                              className="min-w-[38px] min-h-[38px] rounded-lg bg-[#1C1C1E] hover:bg-[#262629] text-[#B3B3B3] hover:text-white flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {acceptedConnections.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B3B3B3]">Conectados</p>
                  <div className="divide-y divide-white/10">
                    {acceptedConnections.map((conn) => {
                      const otherUid =
                        conn.requesterUid === currentUid
                          ? conn.recipientUid
                          : conn.requesterUid;
                      const otherName =
                        conn.requesterUid === currentUid
                          ? conn.recipientName
                          : conn.requesterName;
                      const member = findMember(otherUid);
                      return (
                        <div
                          key={conn.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (member) {
                                onClose();
                                onSelectMember(member);
                              }
                            }}
                            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                          >
                            <MemberAvatar
                              src={member?.photoUrl ?? ''}
                              name={otherName}
                              size="sm"
                              goldRing
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {otherName}
                              </p>
                              {member && (
                                <p className="text-xs text-[#B3B3B3] truncate">
                                  {member.goal}
                                </p>
                              )}
                            </div>
                          </button>
                          <span className="text-xs font-semibold text-[#FFD700] flex items-center gap-1 shrink-0">
                            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Conectados</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {sentRequests.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B3B3B3]">
                    Solicitudes enviadas
                  </p>
                  <div className="divide-y divide-white/10">
                    {sentRequests.map((conn) => {
                      const member = findMember(conn.recipientUid);
                      return (
                        <div
                          key={conn.id}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <MemberAvatar
                              src={member?.photoUrl ?? ''}
                              name={conn.recipientName}
                              size="sm"
                            />
                            <p className="text-sm text-white truncate">
                              {conn.recipientName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRejectOrRemoveConnection(conn.id)}
                            className="min-h-[34px] px-3 rounded-lg bg-[#1C1C1E] text-xs text-[#B3B3B3] hover:text-white cursor-pointer shrink-0"
                          >
                            Solicitud enviada
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {incomingRequests.length === 0 &&
                acceptedConnections.length === 0 &&
                sentRequests.length === 0 && (
                  <div className="py-10 text-center space-y-2">
                    <Users className="w-7 h-7 text-[#B3B3B3] mx-auto" aria-hidden="true" />
                    <p className="text-xs text-[#B3B3B3]">Sin conexiones todavía</p>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
