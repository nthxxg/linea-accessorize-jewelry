import cron from 'node-cron';
import { cleanupExpiredTokens } from './cleanupExpiredTokens.js';

// node-cron runs in-process. In a multi-instance deployment, it will trigger N times—this is acceptable because the cleanup
// operation is idempotent (DELETE WHERE expiresAt < cutoff). TODO for production: Use BullMQ or pg_cron.
export function startCronJobs(): void {
  if (process.env.ENABLE_CRON !== 'true') {
    console.log('[Cron] Disabled (set ENABLE_CRON=true to enable).');
    return;
  }

  // Daily 03:00 Asia/Ho_Chi_Minh — off-peak hours
  cron.schedule(
    '0 3 * * *',
    () => {
      cleanupExpiredTokens().catch((err) =>
        console.error('[Cron] cleanupExpiredTokens failed:', err),
      );
    },
    { timezone: 'Asia/Ho_Chi_Minh' },
  );

  console.log('[Cron] Scheduled: cleanupExpiredTokens daily 03:00 Asia/Ho_Chi_Minh');
}
