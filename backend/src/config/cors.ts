/**
 * CORS Configuration
 *
 * Controls which origins (domains) can call our API.
 * In development: allows the Vite frontend at localhost:8080
 * In production: should be set to your actual domain via CORS_ORIGIN env var
 *
 * FIX: This file was empty, causing app.ts to crash on startup
 * because it imports { corsOptions } from './config/cors'
 */
import { CorsOptions } from 'cors';
import { env } from './env.js';

export const corsOptions: CorsOptions = {
  // origin: Which domains are allowed to call this API
  // Uses CORS_ORIGIN from .env (default: http://localhost:8080)
  origin: env.CORS_ORIGIN,

  // credentials: true allows the browser to send cookies (refresh tokens)
  // Required for JWT refresh token flow via HTTP-only cookies
  credentials: true,

  // Allowed HTTP methods for cross-origin requests
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

  // Allowed headers that the frontend can send
  allowedHeaders: ['Content-Type', 'Authorization'],
};
