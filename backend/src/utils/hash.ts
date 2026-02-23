/**
 * Password Hashing Utilities
 *
 * Uses bcryptjs for secure password hashing (as per SYSTEM_ANALYSIS_EN.md
 * section 4.4 Security Requirements: "Password hashing (BCrypt)").
 *
 * - hashPassword: Used during registration and password change
 * - comparePassword: Used during login to verify credentials
 *
 * Salt rounds = 10 provides a good balance of security and performance.
 *
 * FIX: This file was empty — populated with bcryptjs hash/compare functions
 */
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Hash a plain-text password before storing in database
 */
export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

/**
 * Compare a plain-text password against a stored hash
 * Returns true if they match
 */
export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};
