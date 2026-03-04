import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

export const getCart = async (userId: string) => {
  return prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          discountPrice: true,
          stockQuantity: true,
          status: true,
          images: { where: { isPrimary: true }, take: 1 },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const addToCart = async (userId: string, productId: string, quantity = 1) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, status: true, stockQuantity: true },
  });
  if (!product || product.status !== 'ACTIVE') throw ApiError.badRequest('Product not available');
  if (product.stockQuantity < quantity) throw ApiError.badRequest('Insufficient stock');

  // Upsert: increment if exists, create if not
  return prisma.cartItem.upsert({
    where: { userId_productId: { userId, productId } },
    update: { quantity: { increment: quantity } },
    create: { userId, productId, quantity },
    include: {
      product: {
        select: { id: true, name: true, price: true, discountPrice: true, stockQuantity: true },
      },
    },
  });
};

export const updateCartItem = async (userId: string, productId: string, quantity: number) => {
  const item = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (!item) throw ApiError.notFound('Cart item not found');

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { stockQuantity: true },
  });
  if (product && product.stockQuantity < quantity) {
    throw ApiError.badRequest('Insufficient stock');
  }

  return prisma.cartItem.update({
    where: { userId_productId: { userId, productId } },
    data: { quantity },
  });
};

export const removeCartItem = async (userId: string, productId: string) => {
  const item = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (!item) throw ApiError.notFound('Cart item not found');

  return prisma.cartItem.delete({
    where: { userId_productId: { userId, productId } },
  });
};

export const clearCart = async (userId: string) => {
  return prisma.cartItem.deleteMany({ where: { userId } });
};
