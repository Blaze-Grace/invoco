import { createHash, randomBytes } from 'crypto';

/**
 * Generates a URL-safe random portal token and its SHA-256 digest for DB storage.
 * Raw tokens are never stored in the database; only `tokenHash` is persisted.
 */
export function generatePortalToken(ttlDays = 90): {
  rawToken: string;
  tokenHash: string;
  expiresAt: string;
} {
  const rawToken = randomBytes(24).toString('base64url');
  const tokenHash = hashPortalToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlDays * 86400_000).toISOString();
  return { rawToken, tokenHash, expiresAt };
}

export function hashPortalToken(rawToken: string): string {
  return createHash('sha256').update(rawToken.trim(), 'utf8').digest('hex');
}

export function isTokenExpired(expiresAt: string | null | undefined): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() < Date.now();
}

