import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, ReturnStatus } from '@prisma/client';

// ─── Customer: Create return request ────────────────────────────────────────

interface CreateReturnInput {
  reason: string;
  evidence?: string[];
}

export const createReturnRequest = async (
  userId: string,
  orderId: string,
  input: CreateReturnInput,
) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { returnRequests: true },
  });

  if (!order) throw ApiError.notFound('Order not found');

  if (order.status !== 'DELIVERED') {
    throw ApiError.badRequest('Only delivered orders can be returned');
  }

  // Check return window (7 days from delivery, configurable)
  const returnWindowDays = 7;
  const deliveryDate = order.updatedAt; // approximate delivery date
  const cutoffDate = new Date(deliveryDate);
  cutoffDate.setDate(cutoffDate.getDate() + returnWindowDays);
  if (new Date() > cutoffDate) {
    throw ApiError.badRequest(`Return window has expired (${returnWindowDays} days from delivery)`);
  }

  // Check no existing pending return request
  const existingReturn = order.returnRequests.find(
    (r) => r.status === 'PENDING' || r.status === 'APPROVED' || r.status === 'REFUND_PROCESSING',
  );
  if (existingReturn) {
    throw ApiError.badRequest('A return request already exists for this order');
  }

  // Create return request and update order status
  const [returnRequest] = await prisma.$transaction([
    prisma.returnRequest.create({
      data: {
        orderId,
        userId,
        reason: input.reason,
        evidence: input.evidence || [],
        status: 'PENDING',
      },
    }),
    prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'RETURN_REQUESTED',
        statusHistory: {
          create: {
            fromStatus: order.status,
            toStatus: 'RETURN_REQUESTED',
            note: `Return requested: ${input.reason}`,
            changedBy: userId,
          },
        },
      },
    }),
  ]);

  return returnRequest;
};

// ─── Admin: List return requests ────────────────────────────────────────────

export const listReturnRequests = async (query: {
  page?: string;
  limit?: string;
  status?: string;
  search?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.ReturnRequestWhereInput = {};
  if (query.status) where.status = query.status as ReturnStatus;
  if (query.search) {
    where.OR = [
      { reason: { contains: query.search, mode: 'insensitive' } },
      { order: { orderCode: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.returnRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        order: {
          select: {
            orderCode: true,
            totalAmount: true,
            recipientName: true,
            items: { select: { productName: true, quantity: true, unitPrice: true, totalPrice: true } },
          },
        },
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    }),
    prisma.returnRequest.count({ where }),
  ]);

  return { data, total, page, limit };
};

// ─── Admin: Get return request detail ───────────────────────────────────────

export const getReturnRequestDetail = async (id: string) => {
  const returnRequest = await prisma.returnRequest.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          items: true,
          payment: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      },
      user: {
        select: { id: true, firstName: true, lastName: true, email: true },
      },
    },
  });

  if (!returnRequest) throw ApiError.notFound('Return request not found');
  return returnRequest;
};

// ─── Admin: Approve return request ──────────────────────────────────────────

export const approveReturnRequest = async (
  id: string,
  staffId: string,
  data: { refundAmount: number; adminNotes?: string },
) => {
  const returnRequest = await prisma.returnRequest.findUnique({ where: { id } });
  if (!returnRequest) throw ApiError.notFound('Return request not found');
  if (returnRequest.status !== 'PENDING') {
    throw ApiError.badRequest('Can only approve pending return requests');
  }

  return prisma.returnRequest.update({
    where: { id },
    data: {
      status: 'APPROVED',
      refundAmount: data.refundAmount,
      adminNotes: data.adminNotes,
      processedBy: staffId,
    },
  });
};

// ─── Admin: Reject return request ───────────────────────────────────────────

export const rejectReturnRequest = async (
  id: string,
  staffId: string,
  data: { adminNotes: string },
) => {
  const returnRequest = await prisma.returnRequest.findUnique({
    where: { id },
    include: { order: true },
  });
  if (!returnRequest) throw ApiError.notFound('Return request not found');
  if (returnRequest.status !== 'PENDING') {
    throw ApiError.badRequest('Can only reject pending return requests');
  }

  // Reject the request and revert order status to DELIVERED
  return prisma.$transaction([
    prisma.returnRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        adminNotes: data.adminNotes,
        processedBy: staffId,
      },
    }),
    prisma.order.update({
      where: { id: returnRequest.orderId },
      data: {
        status: 'DELIVERED',
        statusHistory: {
          create: {
            fromStatus: 'RETURN_REQUESTED',
            toStatus: 'DELIVERED',
            note: `Return rejected: ${data.adminNotes}`,
            changedBy: staffId,
          },
        },
      },
    }),
  ]);
};

// ─── Admin: Process refund ──────────────────────────────────────────────────

export const processRefund = async (
  id: string,
  staffId: string,
  data: { refundAmount: number; refundMethod: string; adminNotes?: string },
) => {
  const returnRequest = await prisma.returnRequest.findUnique({
    where: { id },
    include: {
      order: { include: { items: true, payment: true } },
    },
  });
  if (!returnRequest) throw ApiError.notFound('Return request not found');
  if (returnRequest.status !== 'APPROVED') {
    throw ApiError.badRequest('Can only process refund for approved return requests');
  }

  const order = returnRequest.order;

  return prisma.$transaction(async (tx) => {
    // 1. Update return request
    await tx.returnRequest.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        refundAmount: data.refundAmount,
        refundMethod: data.refundMethod,
        adminNotes: data.adminNotes,
        processedBy: staffId,
        processedAt: new Date(),
      },
    });

    // 2. Update payment status to REFUNDED
    if (order.payment) {
      await tx.payment.update({
        where: { orderId: order.id },
        data: { status: 'REFUNDED' },
      });
    }

    // 3. Restore stock
    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { increment: item.quantity } },
        });
        const agg = await tx.productVariant.aggregate({
          where: { productId: item.productId, isActive: true },
          _sum: { stockQuantity: true },
        });
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: agg._sum.stockQuantity ?? 0 },
        });
      } else {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }
      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          variantId: item.variantId ?? null,
          type: 'RETURN_ADD',
          quantity: item.quantity,
          reason: `Return refund for order ${order.orderCode}`,
          staffId,
          orderId: order.id,
          orderItemId: item.id,
        },
      });
    }

    // 4. Update order status to RETURNED
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'RETURNED',
        statusHistory: {
          create: {
            fromStatus: 'RETURN_REQUESTED',
            toStatus: 'RETURNED',
            note: `Refund processed: ${data.refundAmount} via ${data.refundMethod}`,
            changedBy: staffId,
          },
        },
      },
    });

    return { success: true };
  });
};
