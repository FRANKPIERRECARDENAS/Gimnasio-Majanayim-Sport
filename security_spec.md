# Security Specification — Majanayim Sport

## 1. Data Invariants
1. A private `/users/{userId}` document can only be read, created, updated, or deleted by `request.auth.uid == userId`.
2. A `/community/{memberId}` document can only be created, updated, or deleted when `memberId == request.auth.uid` and `incoming().uid == request.auth.uid`.
3. `/users/{userId}/routines/{routineId}`, `/users/{userId}/workouts/{workoutId}`, and `/users/{userId}/attendance/{attendanceId}` belong strictly to `{userId}` (`exists(/databases/$(database)/documents/users/$(userId))` and `request.auth.uid == userId`).
4. `/follows/{followId}` can only be created or deleted by `followerUid == request.auth.uid`, with deterministic ID `followerUid + '__' + targetUid`, `targetUid != followerUid`, and valid existing target in `/community/{targetUid}`. Updates are forbidden.
5. `/connections/{connectionId}` can only be read by a participant in `pairIds`, created with `status == 'pending'` by `requesterUid == request.auth.uid` using canonical sorted ID `pairIds[0] + '__' + pairIds[1]`, and updated ONLY by `recipientUid == request.auth.uid` to transition `pending -> accepted`.
6. All `createdAt` and `updatedAt` timestamps must match `request.time`.
7. `uid` / `ownerId` / `pairIds` / `requesterUid` / `recipientUid` and `createdAt` are immutable after creation.
8. No unauthenticated access is allowed anywhere.
9. All arrays (`trainingDays`, `exercises`, `entries`, `pairIds`) are strictly bounded (`<= 7`, `<= 12`, `<= 15`, `== 2`).
10. Public `followersCount` and `connectionsCount` on `/community/{memberId}` can only mutate by `+/- 1` atomically in the same batch as creating/deleting `/follows/{followId}` or accepting/deleting `/connections/{connectionId}`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1`
2. Authenticated `u2` reading `/users/u1`
3. Authenticated `u1` listing `/users`
4. Authenticated `u1` creating `/users/u1` with `uid: "u2"` (Identity spoofing)
5. Authenticated `u1` creating `/users/u1` with shadow field `isAdmin: true`
6. Authenticated `u1` updating `/users/u1` to mutate `createdAt`
7. Authenticated `u1` creating `/community/u2` (spoofed community card)
8. Authenticated `u1` creating `/community/u1` with `isPublic: false` and `u2` reading it
9. Authenticated `u1` creating `/follows/u2__u3` with `followerUid: "u2"` (follow spoofing)
10. Authenticated `u1` creating `/connections/u1__u2` directly with `status: "accepted"` (state shortcutting)
11. Authenticated `u1` updating `/connections/u1__u2` (where `u1` is `requesterUid`, not `recipientUid`) to `status: "accepted"`
12. Authenticated `u3` listing or reading `/connections/u1__u2` when `u3` is not in `pairIds`
