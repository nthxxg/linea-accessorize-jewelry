import prisma from '../config/database.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, VNPayLogAction, VNPayLogEndpoint } from '@prisma/client';

export const listVNPayLogs = async (query: {
  page?: string;
  limit?: string;
  action?: string;
  endpoint?: string;
  search?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.VNPayLogWhereInput = {};

  if (query.action && (Object.values(VNPayLogAction) as string[]).includes(query.action)) {
    where.action = query.action as VNPayLogAction;
  }
  if (query.endpoint && (Object.values(VNPayLogEndpoint) as string[]).includes(query.endpoint)) {
    where.endpoint = query.endpoint as VNPayLogEndpoint;
  }
  if (query.search) {
    where.OR = [
      { vnpTxnRef: { contains: query.search, mode: 'insensitive' } },
      { vnpTransactionNo: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy: Prisma.VNPayLogOrderByWithRelationInput = { createdAt: 'desc' };

  const [data, total] = await Promise.all([
    prisma.vNPayLog.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        payment: {
          select: {
            id: true,
            status: true,
            order: {
              select: {
                id: true,
                orderCode: true,
                user: {
                  select: { id: true, firstName: true, lastName: true, email: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.vNPayLog.count({ where }),
  ]);

  const mapped = data.map((log) => ({
    id: log.id,
    paymentId: log.paymentId,
    vnpTxnRef: log.vnpTxnRef,
    vnpTransactionNo: log.vnpTransactionNo,
    vnpResponseCode: log.vnpResponseCode,
    vnpAmount: log.vnpAmount,
    rawQuery: log.rawQuery,
    signatureValid: log.signatureValid,
    endpoint: log.endpoint,
    action: log.action,
    rspCode: log.rspCode,
    rspMessage: log.rspMessage,
    createdAt: log.createdAt.toISOString(),
    paymentStatus: log.payment?.status ?? null,
    orderId: log.payment?.order?.id ?? null,
    orderCode: log.payment?.order?.orderCode ?? null,
    customerName: log.payment?.order?.user
      ? `${log.payment.order.user.firstName} ${log.payment.order.user.lastName}`.trim()
      : null,
    customerEmail: log.payment?.order?.user?.email ?? null,
  }));

  return { data: mapped, total, page, limit };
};
