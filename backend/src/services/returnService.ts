import prisma from '../config/database.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, ReturnStatus } from '@prisma/client';
import {
  sendReturnApprovedEmail,
  sendReturnRejectedEmail,
  sendReturnRefundCompletedEmail,
} from './emailService.js';
import { createBulkNotifications, createNotification } from './notificationService.js';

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

  // Check return window (configurable via RETURN_WINDOW_DAYS env var)
  const returnWindowDays = env.RETURN_WINDOW_DAYS;
  if (!order.deliveredAt) {
    throw ApiError.badRequest('Delivery date not recorded for this order');
  }
  const deliveryDate = order.deliveredAt;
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

  // Notify all Admin/Staff about the new return request (fire-and-forget)
  prisma.user
    .findMany({
      where: { role: { in: ['ADMIN', 'STAFF'] }, isActive: true },
      select: { id: true },
    })
    .then((staffUsers) => {
      if (staffUsers.length === 0) return;
      return createBulkNotifications(
        staffUsers.map((u) => u.id),
        {
          type: 'ORDER_STATUS',
          title: `Yêu cầu đổi trả mới #${order.orderCode}`,
          message: `${order.recipientName}: ${input.reason.substring(0, 100)}`,
          linkUrl: `/quan-tri/doi-tra`,
        },
      );
    })
    .catch((err) => console.error('[Notification] Return request notification failed:', err.message));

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
  const returnRequest = await prisma.returnRequest.findUnique({
    where: { id },
    include: {
      order: { select: { orderCode: true, recipientName: true } },
      user: { select: { email: true, firstName: true, lastName: true } },
    },
  });
  if (!returnRequest) throw ApiError.notFound('Return request not found');
  if (returnRequest.status !== 'PENDING') {
    throw ApiError.badRequest('Can only approve pending return requests');
  }

  const result = await prisma.returnRequest.update({
    where: { id },
    data: {
      status: 'APPROVED',
      refundAmount: data.refundAmount,
      adminNotes: data.adminNotes,
      processedBy: staffId,
    },
  });

  // Send approval email to customer (fire-and-forget)
  if (returnRequest.user.email) {
    const customerName = [returnRequest.user.firstName, returnRequest.user.lastName].filter(Boolean).join(' ')
      || returnRequest.order.recipientName;
    sendReturnApprovedEmail(returnRequest.user.email, {
      orderCode: returnRequest.order.orderCode,
      customerName,
      refundAmount: data.refundAmount,
    }).catch((err) => console.error('[Email] Return approved email failed:', err.message));

    createNotification({
      userId: returnRequest.userId,
      type: 'ORDER_STATUS',
      title: `Yêu cầu đổi trả #${returnRequest.order.orderCode} đã được chấp nhận`,
      message: `Vui lòng gửi sản phẩm trả về theo hướng dẫn trong email.`,
      linkUrl: `/tai-khoan/don-hang/${returnRequest.orderId}`,
    }).catch((err) => console.error('[Notification] Return approved notification failed:', err.message));
  }

  return result;
};

// ─── Admin: Reject return request ───────────────────────────────────────────

export const rejectReturnRequest = async (
  id: string,
  staffId: string,
  data: { adminNotes: string },
) => {
  const returnRequest = await prisma.returnRequest.findUnique({
    where: { id },
    include: {
      order: { select: { id: true, orderCode: true, recipientName: true } },
      user: { select: { email: true, firstName: true, lastName: true } },
    },
  });
  if (!returnRequest) throw ApiError.notFound('Return request not found');
  if (returnRequest.status !== 'PENDING') {
    throw ApiError.badRequest('Can only reject pending return requests');
  }

  // Reject the request and revert order status to DELIVERED
  const result = await prisma.$transaction([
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

  // Send rejection email to customer (fire-and-forget)
  if (returnRequest.user.email) {
    const customerName = [returnRequest.user.firstName, returnRequest.user.lastName].filter(Boolean).join(' ')
      || returnRequest.order.recipientName;
    sendReturnRejectedEmail(returnRequest.user.email, {
      orderCode: returnRequest.order.orderCode,
      customerName,
      adminNotes: data.adminNotes,
    }).catch((err) => console.error('[Email] Return rejected email failed:', err.message));

    createNotification({
      userId: returnRequest.userId,
      type: 'ORDER_STATUS',
      title: `Yêu cầu đổi trả #${returnRequest.order.orderCode} không được chấp nhận`,
      message: `Lý do: ${data.adminNotes.substring(0, 100)}`,
      linkUrl: `/tai-khoan/don-hang/${returnRequest.orderId}`,
    }).catch((err) => console.error('[Notification] Return rejected notification failed:', err.message));
  }

  return result;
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
      user: { select: { email: true, firstName: true, lastName: true } },
    },
  });
  if (!returnRequest) throw ApiError.notFound('Return request not found');
  if (returnRequest.status !== 'APPROVED') {
    throw ApiError.badRequest('Can only process refund for approved return requests');
  }

  const order = returnRequest.order;

  const result = await prisma.$transaction(async (tx) => {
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

  // Send refund completed email to customer (fire-and-forget)
  if (returnRequest.user.email) {
    const customerName = [returnRequest.user.firstName, returnRequest.user.lastName].filter(Boolean).join(' ')
      || order.recipientName;
    sendReturnRefundCompletedEmail(returnRequest.user.email, {
      orderCode: order.orderCode,
      customerName,
      refundAmount: data.refundAmount,
      refundMethod: data.refundMethod,
    }).catch((err) => console.error('[Email] Refund completed email failed:', err.message));

    createNotification({
      userId: returnRequest.userId,
      type: 'ORDER_STATUS',
      title: `Hoàn tiền thành công cho đơn hàng #${order.orderCode}`,
      message: `Số tiền ${Number(data.refundAmount).toLocaleString('vi-VN')}đ đã được hoàn.`,
      linkUrl: `/tai-khoan/don-hang/${order.id}`,
    }).catch((err) => console.error('[Notification] Refund completed notification failed:', err.message));
  }

  return result;
};

// ─── Admin: Cancel return request (manual) ────────────────────────────────

export const cancelReturnRequest = async (
  id: string,
  staffId: string,
  data: { adminNotes: string },
) => {
  const returnRequest = await prisma.returnRequest.findUnique({
    where: { id },
    include: {
      order: { select: { id: true, orderCode: true, recipientName: true } },
      user: { select: { email: true, firstName: true, lastName: true } },
    },
  });
  if (!returnRequest) throw ApiError.notFound('Return request not found');
  if (returnRequest.status !== 'APPROVED') {
    throw ApiError.badRequest('Can only cancel approved return requests (e.g. customer did not ship the item back)');
  }

  // Cancel the return and revert order status to DELIVERED
  const result = await prisma.$transaction([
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
            note: `Return cancelled by staff: ${data.adminNotes}`,
            changedBy: staffId,
          },
        },
      },
    }),
  ]);

  // Notify customer about cancellation (fire-and-forget)
  if (returnRequest.user.email) {
    const customerName = [returnRequest.user.firstName, returnRequest.user.lastName].filter(Boolean).join(' ')
      || returnRequest.order.recipientName;
    sendReturnRejectedEmail(returnRequest.user.email, {
      orderCode: returnRequest.order.orderCode,
      customerName,
      adminNotes: data.adminNotes,
    }).catch((err) => console.error('[Email] Return cancel email failed:', err.message));

    createNotification({
      userId: returnRequest.userId,
      type: 'ORDER_STATUS',
      title: `Yêu cầu đổi trả #${returnRequest.order.orderCode} đã bị huỷ`,
      message: `Lý do: ${data.adminNotes.substring(0, 100)}`,
      linkUrl: `/tai-khoan/don-hang/${returnRequest.orderId}`,
    }).catch((err) => console.error('[Notification] Return cancel notification failed:', err.message));
  }

  return result;
};
