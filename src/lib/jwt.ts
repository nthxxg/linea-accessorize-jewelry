/**
 * Lightweight JWT helpers — KHÔNG verify signature (chỉ backend verify được).
 * Dùng để pre-check expiration ở client để tránh request chắc-chắn-401.
 */
export interface JwtPayload {
  exp?: number; // seconds since epoch
  [key: string]: unknown;
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

/** True nếu token thiếu/malformed/đã quá exp (kèm 30s skew). */
export function isJwtExpired(token: string, skewSeconds = 30): boolean {
  const payload = decodeJwt(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
}
