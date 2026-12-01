import prisma from '../config/database.js';

export type AuthAuditAction =
  | 'SIGNUP'
  | 'SIGNIN_SUCCESS'
  | 'SIGNIN_FAILED'
  | 'SIGNIN_BLOCKED_UNVERIFIED'
  | 'VERIFY_EMAIL_SUCCESS'
  | 'VERIFY_EMAIL_FAILED'
  | 'RESEND_VERIFICATION'
  | 'FORGOT_PASSWORD'
  | 'RESET_PASSWORD_SUCCESS'
  | 'LOGOUT';

export interface AuthAuditInput {
  userId: string | null;
  action: AuthAuditAction;
  ipAddress?: string | null;
  details?: Record<string, unknown>;
}

// Fire-and-forget: DO NOT block the authentication thread if the audit fails. Auditing is for observability only;
// users must not be hindered if the database audit encounters an issue.
export async function logAuthEvent(input: AuthAuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId,
        action: input.action,
        entity: 'Auth',
        entityId: input.userId,
        ipAddress: input.ipAddress ?? null,
        details: input.details ? JSON.stringify(input.details) : null,
      },
    });
  } catch (err) {
    console.error('[AuthAudit] write failed:', (err as Error).message);
  }
}

import type { Request } from 'express';

export const getRequestIp = (req: Request): string | null => {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string') return xff.split(',')[0]?.trim() ?? null;
  return req.ip || null;
};
