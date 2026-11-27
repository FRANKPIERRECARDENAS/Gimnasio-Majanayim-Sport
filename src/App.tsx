import { useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  AppTab,
  AttendanceRecord,
  CommunityMember,
  ConnectionRelation,
  FollowRelation,
  Routine,
  UserProfile,
  WorkoutLog,
} from './types/gym';
import { createStarterRoutines, DEMO_COMMUNITY_MEMBERS } from './data/seedData';
import { auth, googleProvider } from './services/firebase';
import {
  acceptConnectionRequestInFirestore,
  clearLocalState,
  deleteConnectionInFirestore,
  deleteUserAccountDataInFirestore,
  ensureStarterRoutinesInFirestore,
  fetchUserProfileFromFirestore,
  followMemberInFirestore,
  hasSeenWelcomeTour,
  loadLocalState,
  markWelcomeTourSeen,
  saveAttendanceToFirestore,
  saveLocalState,
  saveRoutineToFirestore,
  saveWorkoutToFirestore,
  sendConnectionRequestInFirestore,
  subscribeUserCollections,
  syncUserProfileToFirestore,
  unfollowMemberInFirestore,
} from './services/gymStore';
import {
  buildConnectionId,
  buildFollowId,
  canonicalPairIds,
  computeMemberSocialCounts,
  getTodayDateKey,
} from './utils/gymLogic';
import { mapGoogleAuthError, shouldFallbackToRedirect } from './utils/authErrors';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLoader } from './components/BrandCrest';
import { OnboardingFlow } from './components/OnboardingFlow';
import { WelcomeTour } from './components/WelcomeTour';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { CommunityView } from './components/CommunityView';
import { RoutinesView } from './components/RoutinesView';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { ProfileView } from './components/ProfileView';
import { MemberDetailSheet } from './components/MemberDetailSheet';
import { RelationsTab, SocialRelationsSheet } from './components/SocialRelationsSheet';

function MajanayimApp() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const local = loadLocalState();
    if (local.profile?.onboardingComplete) return local.profile;
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      const demoProfile: UserProfile = {
        uid: 'local-autostart',
        name: 'Carlos Méndez',
        age: 26,
        photoUrl: '',
        whatsapp: '+52 55 1234 5678',
        instagram: '',
        socialNetwork: 'instagram',
        socialHandle: '@carlos.majanayim',
        schedule: 'Tarde',
        arrivalTime: '18:00',
        departureTime: '20:00',
        trainingDays: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'],
        goal: 'Fuerza',
        favoriteMusic: 'Numb — Linkin Park',
        favoriteSong: { title: 'Numb', artist: 'Linkin Park', source: 'manual' },
        shareContact: true,
        onboardingComplete: true,
      };
      return demoProfile;
    }
    return null;
  });

  const [routines, setRoutines] = useState<Routine[]>(() => {
    const local = loadLocalState();
    if (local.routines.length > 0) return local.routines;
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      return createStarterRoutines('local-autostart');
    }
    return [];
  });

  const [workouts, setWorkouts] = useState<WorkoutLog[]>(() => loadLocalState().workouts);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(
    () => loadLocalState().attendance,
  );
  const [follows, setFollows] = useState<FollowRelation[]>(() => loadLocalState().follows);
  const [connections, setConnections] = useState<ConnectionRelation[]>(
    () => loadLocalState().connections,
  );
  const [cloudMembers, setCloudMembers] = useState<CommunityMember[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('inicio');
  const [activeWorkoutRoutine, setActiveWorkoutRoutine] = useState<Routine | null>(null);
  const [selectedMember, setSelectedMember] = useState<CommunityMember | null>(null);
  const [relationsOpen, setRelationsOpen] = useState(false);
  const [relationsTab, setRelationsTab] = useState<RelationsTab>('seguidores');
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [authBannerError, setAuthBannerError] = useState('');
  const [showWelcomeTour, setShowWelcomeTour] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('tour') === '1',
  );
  const profileRef = useRef(profile);
  profileRef.current = profile;

  // Persist local state whenever core state changes (never persist synthetic ?autostart=1 preview)
  useEffect(() => {
    if (!profile || profile.uid === 'local-autostart') return;
    saveLocalState({ profile, routines, workouts, attendance, follows, connections });
  }, [profile, routines, workouts, attendance, follows, connections]);

  // Listen to Firebase Auth state & resolve any standalone redirect login result
  useEffect(() => {
    let unsubscribeCollections: (() => void) | null = null;

    getRedirectResult(auth).catch((err) => {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      const mapped = mapGoogleAuthError(err, host);
      if (!mapped.isCancelled) {
        setAuthBannerError(mapped.message);
      }
    });

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (unsubscribeCollections) {
        unsubscribeCollections();
        unsubscribeCollections = null;
      }

      if (user) {
        setAuthBannerError('');
        try {
          const currentProfile = profileRef.current;
          const remoteProfile = await fetchUserProfileFromFirestore(user.uid);
          if (remoteProfile) {
            markWelcomeTourSeen(remoteProfile.uid);
            setShowWelcomeTour(false);
            setProfile(remoteProfile);
            await ensureStarterRoutinesInFirestore(user.uid);
          } else if (
            currentProfile &&
            currentProfile.onboardingComplete &&
            currentProfile.uid !== 'local-autostart'
          ) {
            const migrated: UserProfile = { ...currentProfile, uid: user.uid };
            await syncUserProfileToFirestore(migrated);
            setProfile(migrated);
            await ensureStarterRoutinesInFirestore(user.uid);
          }

          unsubscribeCollections = subscribeUserCollections(user.uid, {
            onRoutines: (list) => {
              if (list.length > 0) setRoutines(list);
            },
            onWorkouts: (list) => setWorkouts(list),
            onAttendance: (list) => setAttendance(list),
            onCommunity: (list) => setCloudMembers(list),
            onFollows: (remoteFollows) => setFollows(remoteFollows),
            onConnections: (remoteConnections) => setConnections(remoteConnections),
          });
        } catch (err) {
          console.error('Firebase sync error:', err);
        }
      } else {
        setCloudMembers([]);
      }
      setAuthReady(true);
    });

    return () => {
      unsubAuth();
      if (unsubscribeCollections) unsubscribeCollections();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleSignIn = async (): Promise<'existing' | 'new' | 'redirect'> => {
    setAuthBannerError('');
    let result;
    try {
      result = await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const isTopWindow = typeof window !== 'undefined' && window.self === window.top;
      if (shouldFallbackToRedirect(error, isTopWindow)) {
        await signInWithRedirect(auth, googleProvider);
        return 'redirect';
      }
      throw error;
    }

    const signedUser = result.user;
    if (!signedUser) return 'new';

    const currentProfile = profileRef.current;
    if (
      currentProfile?.onboardingComplete &&
      currentProfile.uid !== 'local-autostart'
    ) {
      setSyncingCloud(true);
      try {
        const migrated: UserProfile = {
          ...currentProfile,
          uid: signedUser.uid,
          name: currentProfile.name || signedUser.displayName || 'Atleta',
        };
        await syncUserProfileToFirestore(migrated);
        await ensureStarterRoutinesInFirestore(signedUser.uid);
        setProfile(migrated);
      } finally {
        setSyncingCloud(false);
      }
      return 'existing';
    }

    const remoteProfile = await fetchUserProfileFromFirestore(signedUser.uid);
    if (remoteProfile) {
      markWelcomeTourSeen(remoteProfile.uid);
      setShowWelcomeTour(false);
      setProfile(remoteProfile);
      await ensureStarterRoutinesInFirestore(signedUser.uid);
      return 'existing';
    }
    return 'new';
  };

  const resetClientSession = () => {
    clearLocalState();
    setProfile(null);
    setRoutines([]);
    setWorkouts([]);
    setAttendance([]);
    setFollows([]);
    setConnections([]);
    setCloudMembers([]);
    setSelectedMember(null);
    setRelationsOpen(false);
    setActiveWorkoutRoutine(null);
    setActiveTab('inicio');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    resetClientSession();
  };

  const handleDeleteProfile = async () => {
    setSyncingCloud(true);
    try {
      if (authUser) {
        await deleteUserAccountDataInFirestore(authUser.uid);
        await signOut(auth);
      }
      resetClientSession();
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleCompleteOnboarding = async (newProfile: UserProfile) => {
    const uid = authUser?.uid || newProfile.uid;
    const finalized: UserProfile = { ...newProfile, uid, onboardingComplete: true };
    const starterRoutines =
      routines.length > 0 ? routines : createStarterRoutines(uid);

    setProfile(finalized);
    setRoutines(starterRoutines);
    if (!hasSeenWelcomeTour(uid)) {
      setShowWelcomeTour(true);
    }
    saveLocalState({
      profile: finalized,
      routines: starterRoutines,
      workouts,
      attendance,
      follows,
      connections,
    });

    if (authUser) {
      await syncUserProfileToFirestore(finalized);
      await ensureStarterRoutinesInFirestore(authUser.uid);
    }
  };

  const handleUpdateProfile = async (next: UserProfile) => {
    setProfile(next);
    if (authUser) {
      await syncUserProfileToFirestore(next);
    }
  };

  const handleSaveRoutine = async (routine: Routine) => {
    setRoutines((prev) => {
      const exists = prev.some((r) => r.id === routine.id);
      return exists
        ? prev.map((r) => (r.id === routine.id ? routine : r))
        : [...prev, routine];
    });
    if (authUser) {
      await saveRoutineToFirestore(authUser.uid, routine);
    }
  };

  const handleFinishWorkout = async (workout: WorkoutLog) => {
    setWorkouts((prev) => [workout, ...prev]);
    setActiveWorkoutRoutine(null);
    setActiveTab('perfil');
    if (authUser) {
      await saveWorkoutToFirestore(authUser.uid, workout);
    }
  };

  const handleCheckInAttendance = async () => {
    if (!profile) return;
    const todayKey = getTodayDateKey();
    if (attendance.some((a) => a.dateKey === todayKey)) return;

    const record: AttendanceRecord = {
      id: `att-${todayKey}`,
      ownerId: profile.uid,
      dateKey: todayKey,
      scheduleSlot: profile.schedule,
      createdAt: new Date().toISOString(),
    };

    setAttendance((prev) => [record, ...prev]);
    if (authUser) {
      await saveAttendanceToFirestore(authUser.uid, record);
    }
  };

  const handleToggleFollow = async (member: CommunityMember) => {
    if (!profile) return;
    const followId = buildFollowId(profile.uid, member.uid);
    const alreadyFollowing = follows.some(
      (f) => f.followerUid === profile.uid && f.targetUid === member.uid,
    );

    if (alreadyFollowing) {
      setFollows((prev) =>
        prev.filter((f) => !(f.followerUid === profile.uid && f.targetUid === member.uid)),
      );
      if (authUser && !member.isDemo) {
        await unfollowMemberInFirestore(authUser.uid, member.uid);
      }
    } else {
      const newFollow: FollowRelation = {
        id: followId,
        followerUid: profile.uid,
        targetUid: member.uid,
        followerName: profile.name,
        targetName: member.name,
        createdAt: new Date().toISOString(),
      };
      setFollows((prev) => [newFollow, ...prev.filter((f) => f.id !== followId)]);
      if (authUser && !member.isDemo) {
        await followMemberInFirestore(profile, member);
      }
    }
  };

  const handleUnfollowByUid = async (targetUid: string) => {
    if (!profile) return;
    setFollows((prev) =>
      prev.filter((f) => !(f.followerUid === profile.uid && f.targetUid === targetUid)),
    );
    if (authUser && !targetUid.startsWith('demo-')) {
      await unfollowMemberInFirestore(authUser.uid, targetUid);
    }
  };

  const handleSendConnection = async (member: CommunityMember) => {
    if (!profile) return;
    const connectionId = buildConnectionId(profile.uid, member.uid);
    const pairIds = canonicalPairIds(profile.uid, member.uid);
    const now = new Date().toISOString();
    const newConn: ConnectionRelation = {
      id: connectionId,
      pairIds,
      requesterUid: profile.uid,
      recipientUid: member.uid,
      requesterName: profile.name,
      recipientName: member.name,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    setConnections((prev) => [newConn, ...prev.filter((c) => c.id !== connectionId)]);
    if (authUser && !member.isDemo) {
      await sendConnectionRequestInFirestore(profile, member);
    }
  };

  const handleAcceptConnection = async (connectionId: string) => {
    const existing = connections.find((c) => c.id === connectionId);
    setConnections((prev) =>
      prev.map((c) =>
        c.id === connectionId
          ? { ...c, status: 'accepted', updatedAt: new Date().toISOString() }
          : c,
      ),
    );
    if (authUser && existing && !existing.pairIds.some((id) => id.startsWith('demo-'))) {
      await acceptConnectionRequestInFirestore(connectionId);
    }
  };

  const handleRejectOrRemoveConnection = async (connectionId: string) => {
    const existing = connections.find((c) => c.id === connectionId);
    setConnections((prev) => prev.filter((c) => c.id !== connectionId));
    if (authUser && existing && !existing.pairIds.some((id) => id.startsWith('demo-'))) {
      await deleteConnectionInFirestore(connectionId);
    }
  };

  if ((!authReady && !profile) || syncingCloud) {
    return (
      <BrandLoader
        label={syncingCloud ? 'Sincronizando tu cuenta...' : 'Cargando...'}
        fullscreen
      />
    );
  }

  if (!profile || !profile.onboardingComplete) {
    return (
      <OnboardingFlow
        initialProfile={
          authUser
            ? {
                name: authUser.displayName ?? '',
                photoUrl: authUser.photoURL ?? '',
              }
            : null
        }
        authUid={authUser?.uid ?? null}
        authEmail={authUser?.email ?? null}
        initialAuthError={authBannerError}
        onGoogleSignIn={handleGoogleSignIn}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  if (showWelcomeTour) {
    return (
      <WelcomeTour
        onComplete={() => {
          markWelcomeTourSeen(profile.uid);
          setShowWelcomeTour(false);
        }}
      />
    );
  }

  if (activeWorkoutRoutine) {
    return (
      <ActiveWorkoutView
        routine={activeWorkoutRoutine}
        ownerId={profile.uid}
        onFinish={handleFinishWorkout}
        onCancel={() => setActiveWorkoutRoutine(null)}
      />
    );
  }

  const realUids = new Set(cloudMembers.map((m) => m.uid));
  const mergedCommunity: CommunityMember[] = [
    ...cloudMembers,
    ...DEMO_COMMUNITY_MEMBERS.filter((d) => !realUids.has(d.uid)),
  ];

  const selectedMemberFollowing = selectedMember
    ? follows.some(
        (f) => f.followerUid === profile.uid && f.targetUid === selectedMember.uid,
      )
    : false;
  const selectedMemberConnection = selectedMember
    ? connections.find((c) => c.id === buildConnectionId(profile.uid, selectedMember.uid))
    : undefined;
  const selectedMemberCounts = selectedMember
    ? computeMemberSocialCounts(selectedMember, follows, connections)
    : { followersCount: 0, connectionsCount: 0 };

  return (
    <div className="min-h-screen bg-black text-white lg:pl-64 pb-24 lg:pb-10">
      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activeTab === 'inicio' && (
          <HomeView
            profile={profile}
            routines={routines}
            workouts={workouts}
            attendance={attendance}
            communityMembers={mergedCommunity}
            onStartWorkout={(r) => setActiveWorkoutRoutine(r)}
            onCheckInAttendance={handleCheckInAttendance}
            onSelectMember={(m) => setSelectedMember(m)}
            onOpenCommunity={() => setActiveTab('comunidad')}
            onOpenRoutines={() => setActiveTab('rutinas')}
          />
        )}

        {activeTab === 'comunidad' && (
          <CommunityView
            currentUser={profile}
            members={mergedCommunity}
            follows={follows}
            connections={connections}
            onSelectMember={(m) => setSelectedMember(m)}
            onOpenRelations={(tab) => {
              setRelationsTab(tab);
              setRelationsOpen(true);
            }}
          />
        )}

        {activeTab === 'rutinas' && (
          <RoutinesView
            ownerId={profile.uid}
            routines={routines}
            onSaveRoutine={handleSaveRoutine}
            onStartWorkout={(r) => setActiveWorkoutRoutine(r)}
          />
        )}

        {activeTab === 'perfil' && (
          <ProfileView
            profile={profile}
            workouts={workouts}
            attendance={attendance}
            follows={follows}
            connections={connections}
            authUid={authUser?.uid ?? null}
            onUpdateProfile={handleUpdateProfile}
            onCheckInAttendance={handleCheckInAttendance}
            onOpenRelations={(tab) => {
              setRelationsTab(tab);
              setRelationsOpen(true);
            }}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onDeleteProfile={handleDeleteProfile}
          />
        )}
      </main>

      <MemberDetailSheet
        member={selectedMember}
        currentUid={profile.uid}
        isFollowing={selectedMemberFollowing}
        followersCount={selectedMemberCounts.followersCount}
        connectionsCount={selectedMemberCounts.connectionsCount}
        connection={selectedMemberConnection}
        onClose={() => setSelectedMember(null)}
        onToggleFollow={handleToggleFollow}
        onSendConnection={handleSendConnection}
        onAcceptConnection={handleAcceptConnection}
        onRejectOrRemoveConnection={handleRejectOrRemoveConnection}
      />

      <SocialRelationsSheet
        key={relationsTab}
        open={relationsOpen}
        initialTab={relationsTab}
        currentUid={profile.uid}
        follows={follows}
        connections={connections}
        communityMembers={mergedCommunity}
        onClose={() => setRelationsOpen(false)}
        onSelectMember={(m) => setSelectedMember(m)}
        onUnfollow={handleUnfollowByUid}
        onAcceptConnection={handleAcceptConnection}
        onRejectOrRemoveConnection={handleRejectOrRemoveConnection}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MajanayimApp />
    </ErrorBoundary>
  );
}
