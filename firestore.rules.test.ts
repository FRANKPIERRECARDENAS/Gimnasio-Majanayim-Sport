import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules includes global default-deny safety net', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test('firestore.rules enforces email_verified on isSignedIn', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
});

test('firestore.rules avoids blanket list reads', () => {
  assert.equal(/allow\s+(read|list)\s*:\s*if\s+isSignedIn\(\)\s*;/.test(rulesContent), false);
});

test('firestore.rules covers all collections in firebase-blueprint.json', () => {
  const blueprint = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'),
  );
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.includes('/users/{userId}'));
  assert.ok(paths.includes('/community/{memberId}'));
  assert.ok(paths.includes('/users/{userId}/routines/{routineId}'));
  assert.ok(paths.includes('/users/{userId}/workouts/{workoutId}'));
  assert.ok(paths.includes('/users/{userId}/attendance/{attendanceId}'));
  assert.ok(paths.includes('/follows/{followId}'));
  assert.ok(paths.includes('/connections/{connectionId}'));

  assert.match(rulesContent, /match \/users\/\{userId\}/);
  assert.match(rulesContent, /match \/routines\/\{routineId\}/);
  assert.match(rulesContent, /match \/workouts\/\{workoutId\}/);
  assert.match(rulesContent, /match \/attendance\/\{attendanceId\}/);
  assert.match(rulesContent, /match \/community\/\{memberId\}/);
  assert.match(rulesContent, /match \/follows\/\{followId\}/);
  assert.match(rulesContent, /match \/connections\/\{connectionId\}/);
});

test('community get rule guards against null resource when owner checks doc existence', () => {
  assert.match(
    rulesContent,
    /allow get:\s*if\s+isValidId\(memberId\)\s*&&\s*\(isOwner\(memberId\)\s*\|\|\s*\(isSignedIn\(\)\s*&&\s*resource\s*!=\s*null/,
  );
});

test('connections rule enforces pending-only creation and recipient-only acceptance', () => {
  assert.match(rulesContent, /incoming\(\)\.status == 'pending'/);
  assert.match(rulesContent, /existing\(\)\.status == 'pending'/);
  assert.match(rulesContent, /incoming\(\)\.status == 'accepted'/);
  assert.match(rulesContent, /request\.auth\.uid == existing\(\)\.recipientUid/);
  assert.match(rulesContent, /affectedKeys\(\)\.hasOnly\(\['status', 'updatedAt'\]\)/);
});

test('follows rule enforces deterministic ID and follower ownership', () => {
  assert.match(rulesContent, /followId == data\.followerUid \+ '__' \+ data\.targetUid/);
  assert.match(rulesContent, /incoming\(\)\.followerUid == request\.auth\.uid/);
  assert.match(rulesContent, /existing\(\)\.followerUid == request\.auth\.uid/);
});

test('community rule enforces atomic +/-1 follower and connection counter synchronization', () => {
  assert.match(rulesContent, /function isValidFollowerCounterSync/);
  assert.match(rulesContent, /function isValidConnectionCounterSync/);
  assert.match(rulesContent, /existsAfter\(\/databases\/\$\(database\)\/documents\/follows/);
  assert.match(rulesContent, /getAfter\(\/databases\/\$\(database\)\/documents\/connections/);
  assert.match(rulesContent, /song\.previewUrl\.matches\('\^https:\/\/\.\*'\)/);
});
