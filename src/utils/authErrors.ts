export interface MappedAuthError {
  code: string;
  message: string;
  isCancelled: boolean;
}

export function extractFirebaseAuthCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const raw = (error as { code?: unknown }).code;
    if (typeof raw === 'string') return raw;
  }
  return '';
}

export function shouldFallbackToRedirect(error: unknown, isTopWindow: boolean): boolean {
  if (!isTopWindow) return false;
  const code = extractFirebaseAuthCode(error);
  return code === 'auth/popup-blocked';
}

export function mapGoogleAuthError(error: unknown, hostname = ''): MappedAuthError {
  const code = extractFirebaseAuthCode(error);
  const cleanHost = hostname.trim();

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        isCancelled: false,
        message: cleanHost
          ? `El dominio "${cleanHost}" no está autorizado en Firebase. Agrégalo en Firebase Console → Authentication → Settings → Authorized domains.`
          : 'Este dominio no está autorizado en Firebase Authentication. Agrégalo en Firebase Console → Authorized domains.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        isCancelled: false,
        message:
          'El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes e inténtalo de nuevo.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        isCancelled: true,
        message: 'Se cerró la ventana de Google antes de completar el inicio de sesión.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        isCancelled: false,
        message: 'No se pudo conectar con Google por un problema de red. Verifica tu conexión.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        isCancelled: false,
        message: 'El proveedor de Google no está habilitado en Firebase Authentication.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        isCancelled: false,
        message: 'Ya existe una cuenta registrada con este correo usando otro método de acceso.',
      };
    default:
      return {
        code: code || 'unknown',
        isCancelled: false,
        message: 'No se pudo conectar con Google. Inténtalo nuevamente.',
      };
  }
}
