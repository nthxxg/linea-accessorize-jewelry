import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

export const getWishlist = async (userId: string) => {
  return prisma.wishlistItem.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          discountPrice: true,
          status: true,
          images: { where: { isPrimary: true }, take: 1 },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const addToWishlist = async (userId: string, productId: string) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, status: true },
  });
  if (!product || product.status === 'DELETED') throw ApiError.badRequest('Product not found');

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (existing) throw ApiError.badRequest('Product already in wishlist');

  return prisma.wishlistItem.create({
    data: { userId, productId },
  });
};

export const removeFromWishlist = async (userId: string, productId: string) => {
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (!existing) throw ApiError.notFound('Wishlist item not found');

  return prisma.wishlistItem.delete({
    where: { userId_productId: { userId, productId } },
  });
};
