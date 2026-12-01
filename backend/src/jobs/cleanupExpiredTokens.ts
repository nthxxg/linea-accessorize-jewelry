import prisma from '../config/database.js';

// Delete tokens that expired more than 7 days ago. We maintain a 7-day window for auditing/debugging 
// (e.g., if a user reports, "I clicked the link but got an error," we can still look up which token was generated).
export async function cleanupExpiredTokens(): Promise<{ verification: number; reset: number }> {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [verification, reset] = await Promise.all([
    prisma.emailVerificationToken.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
    prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: cutoff } } }),
  ]);

  console.log(
    `[Cleanup] Deleted ${verification.count} verification + ${reset.count} reset tokens (older than 7d).`,
  );
  return { verification: verification.count, reset: reset.count };
}
