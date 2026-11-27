import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFirebaseAuthCode,
  mapGoogleAuthError,
  shouldFallbackToRedirect,
} from './authErrors';

test('mapGoogleAuthError explains unauthorized-domain with the deployed hostname', () => {
  const mapped = mapGoogleAuthError(
    { code: 'auth/unauthorized-domain' },
    'majanayim-sport.vercel.app',
  );
  assert.equal(mapped.code, 'auth/unauthorized-domain');
  assert.equal(mapped.isCancelled, false);
  assert.match(mapped.message, /majanayim-sport\.vercel\.app/);
  assert.match(mapped.message, /Authorized domains/);
});

test('mapGoogleAuthError marks user popup close as cancelled', () => {
  const mapped = mapGoogleAuthError({ code: 'auth/popup-closed-by-user' });
  assert.equal(mapped.isCancelled, true);
  assert.match(mapped.message, /ventana de Google/i);
});

test('shouldFallbackToRedirect returns true only in top-level window when popup is blocked', () => {
  assert.equal(shouldFallbackToRedirect({ code: 'auth/popup-blocked' }, true), true);
  assert.equal(shouldFallbackToRedirect({ code: 'auth/popup-blocked' }, false), false);
  assert.equal(shouldFallbackToRedirect({ code: 'auth/unauthorized-domain' }, true), false);
});

test('extractFirebaseAuthCode handles non-error objects safely', () => {
  assert.equal(extractFirebaseAuthCode(null), '');
  assert.equal(extractFirebaseAuthCode(new Error('generic')), '');
  assert.equal(extractFirebaseAuthCode({ code: 'auth/network-request-failed' }), 'auth/network-request-failed');
});
