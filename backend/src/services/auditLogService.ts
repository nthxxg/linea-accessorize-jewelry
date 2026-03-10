import prisma from '../config/database.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';

export const listAuditLogs = async (query: {
  page?: string;
  limit?: string;
  userId?: string;
  action?: string;
  entity?: string;
  search?: string;
  sort?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.AuditLogWhereInput = {};
  if (query.userId) where.userId = query.userId;
  if (query.action) where.action = query.action;
  if (query.entity) where.entity = query.entity;
  if (query.search) {
    where.OR = [
      { action: { contains: query.search, mode: 'insensitive' } },
      { entity: { contains: query.search, mode: 'insensitive' } },
      { details: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy: Prisma.AuditLogOrderByWithRelationInput = { createdAt: 'desc' };

  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, role: true, avatarUrl: true },
        },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  // Flatten user info into each log entry for the frontend
  const mapped = data.map((log) => ({
    id: log.id,
    userId: log.userId,
    userName: log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System',
    userRole: log.user?.role ?? 'SYSTEM',
    userAvatarUrl: log.user?.avatarUrl ?? null,
    action: log.action,
    entity: log.entity,
    entityId: log.entityId,
    details: log.details,
    ipAddress: log.ipAddress,
    createdAt: log.createdAt.toISOString(),
  }));

  return { data: mapped, total, page, limit };
};
