import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';

export const createReview = async (
  userId: string,
  data: { productId: string; rating: number; comment?: string; images?: string[] },
) => {
  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  // Check for existing review (unique constraint: productId + userId)
  const existing = await prisma.review.findUnique({
    where: { productId_userId: { productId: data.productId, userId } },
  });
  if (existing) throw ApiError.badRequest('Bạn đã đánh giá sản phẩm này rồi');

  // Check if user has purchased this product (verified purchase)
  const hasPurchased = await prisma.orderItem.findFirst({
    where: {
      productId: data.productId,
      order: { userId, status: 'DELIVERED' },
    },
  });

  return prisma.review.create({
    data: {
      productId: data.productId,
      userId,
      rating: data.rating,
      comment: data.comment,
      images: data.images ?? [],
      isVerifiedPurchase: !!hasPurchased,
    },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
    },
  });
};

export const updateReview = async (
  userId: string,
  reviewId: string,
  data: { rating?: number; comment?: string; images?: string[] },
) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw ApiError.notFound('Không tìm thấy đánh giá');
  if (review.userId !== userId) throw ApiError.forbidden('Bạn chỉ có thể chỉnh sửa đánh giá của mình');

  return prisma.review.update({
    where: { id: reviewId },
    data,
    include: {
      user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
    },
  });
};

export const deleteReview = async (userId: string, reviewId: string, role: string) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw ApiError.notFound('Không tìm thấy đánh giá');

  // Owner or admin can delete
  if (review.userId !== userId && role !== 'ADMIN') {
    throw ApiError.forbidden('Bạn chỉ có thể xóa đánh giá của mình');
  }

  return prisma.review.delete({ where: { id: reviewId } });
};

export const getProductReviews = async (
  productId: string,
  query: { page?: string; limit?: string; minRating?: string; maxRating?: string },
) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.ReviewWhereInput = { productId };
  if (query.minRating || query.maxRating) {
    where.rating = {};
    if (query.minRating) where.rating.gte = parseInt(query.minRating, 10);
    if (query.maxRating) where.rating.lte = parseInt(query.maxRating, 10);
  }

  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
    }),
    prisma.review.count({ where }),
  ]);

  // Compute summary stats
  const allRatings = await prisma.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  return {
    data,
    total,
    page,
    limit,
    summary: {
      averageRating: Math.round((allRatings._avg.rating ?? 0) * 10) / 10,
      totalReviews: allRatings._count.rating,
    },
  };
};

export const adminListReviews = async (query: {
  page?: string;
  limit?: string;
  productId?: string;
  userId?: string;
  minRating?: string;
  maxRating?: string;
  reported?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.ReviewWhereInput = {};
  if (query.productId) where.productId = query.productId;
  if (query.userId) where.userId = query.userId;
  if (query.reported === 'true') {
    where.isReported = true;
    where.reportDismissed = false;
  }
  if (query.minRating || query.maxRating) {
    where.rating = {};
    if (query.minRating) where.rating.gte = parseInt(query.minRating, 10);
    if (query.maxRating) where.rating.lte = parseInt(query.maxRating, 10);
  }

  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.review.count({ where }),
  ]);

  return { data, total, page, limit };
};

// ─── Report / Dismiss ───────────────────────────────────────────────────────

export const reportReview = async (
  reviewId: string,
  data: { reason: string; details?: string },
) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw ApiError.notFound('Không tìm thấy đánh giá');
  if (review.isReported) throw ApiError.badRequest('Đánh giá này đã được báo cáo trước đó');

  return prisma.review.update({
    where: { id: reviewId },
    data: {
      isReported: true,
      reportReason: data.reason,
      reportDetails: data.details,
      reportedAt: new Date(),
    },
  });
};

export const dismissReport = async (reviewId: string) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw ApiError.notFound('Không tìm thấy đánh giá');

  return prisma.review.update({
    where: { id: reviewId },
    data: {
      reportDismissed: true,
    },
  });
};
