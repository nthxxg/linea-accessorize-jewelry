import crypto from 'crypto';

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

// SHA-256 hex của token. Lưu cái này trong DB; KHÔNG BAO GIỜ lưu plaintext.
// Token đã có 256-bit entropy nên không cần slow hash (bcrypt) — SHA-256 đủ chống preimage.
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
