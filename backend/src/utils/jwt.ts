/**
 * JWT Utility Functions
 *
 * Handles generation and verification of JSON Web Tokens for authentication.
 * Two token types are used (as per SYSTEM_ANALYSIS_EN.md security requirements):
 *   - Access Token: Short-lived (15m), sent in Authorization header
 *   - Refresh Token: Long-lived (7d), used to get new access tokens
 *
 * FIX: This file was empty — populated with JWT sign/verify logic
 */
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';

// Payload shape stored inside the JWT
export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

/**
 * Generate a short-lived access token (default: 15 minutes)
 * Used for authenticating API requests via Bearer header
 *
 * FIX: @types/jsonwebtoken now expects expiresIn to be a number (seconds)
 * or a typed StringValue, not a plain string. We cast via SignOptions to
 * allow the string values from .env (e.g., "15m", "7d").
 */
export const generateAccessToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
};

/**
 * Generate a long-lived refresh token (default: 7 days)
 * Stored in HTTP-only cookie or localStorage, used to obtain new access tokens
 */
export const generateRefreshToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, options);
};

/**
 * Verify and decode an access token
 * Throws if token is invalid or expired
 */
export const verifyAccessToken = (token: string): JwtPayload => {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
};

/**
 * Verify and decode a refresh token
 * Throws if token is invalid or expired
 */
export const verifyRefreshToken = (token: string): JwtPayload => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
};
