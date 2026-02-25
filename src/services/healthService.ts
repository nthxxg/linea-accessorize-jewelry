/**
 * Health Check Service
 *
 * Used in Phase 1D to verify frontend ↔ backend connectivity.
 * Calls the /api/health endpoint on the backend.
 *
 * This does NOT use the apiClient (which adds auth headers),
 * because health check should work without authentication.
 */
import axios from 'axios';
import { env } from '@/config/env';

export interface HealthCheckResult {
  ok: boolean;
  apiUrl: string;
  status?: string;
  timestamp?: string;
  latencyMs: number;
  error?: string;
}

export async function checkBackendHealth(): Promise<HealthCheckResult> {
  const apiUrl = `${env.API_URL}/api/health`;
  const start = performance.now();

  try {
    const { data } = await axios.get(apiUrl, { timeout: 5000 });
    const latencyMs = Math.round(performance.now() - start);

    return {
      ok: data.status === 'ok',
      apiUrl,
      status: data.status,
      timestamp: data.timestamp,
      latencyMs,
    };
  } catch (error) {
    const latencyMs = Math.round(performance.now() - start);
    const message = axios.isAxiosError(error)
      ? error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK'
        ? 'Backend server is not running. Start it with: cd backend && npm run dev'
        : `HTTP ${error.response?.status}: ${error.message}`
      : 'Unknown error';

    return {
      ok: false,
      apiUrl,
      latencyMs,
      error: message,
    };
  }
}
