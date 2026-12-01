/**
 * Frontend Environment Configuration
 *
 * Centralizes all environment variables in one place.
 * Vite exposes env vars prefixed with VITE_ via import.meta.env
 *
 * Usage:
 *   import { env } from '@/config/env';
 *   console.log(env.API_URL); // "http://localhost:3001"
 */

export const env = {
  /** Backend API base URL (no trailing slash) */
  API_URL: import.meta.env.VITE_API_URL || 'http://localhost:3001',

  /** Application display name */
  APP_NAME: import.meta.env.VITE_APP_NAME || 'Linea Accessorize',

  /** Is development mode */
  IS_DEV: import.meta.env.DEV,
} as const;
