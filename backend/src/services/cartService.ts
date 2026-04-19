import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

// Helper: find cart item by userId, productId, and optional variantId
function cartItemWhere(userId: string, productId: string, variantId?: string | null) {
  if (variantId) {
    return { userId_productId_variantId: { userId, productId, variantId } };
  }
  // For non-variant items, we need to find where variantId IS NULL
  // Prisma doesn't support null in compound unique, so use findFirst
  return undefined;
}

async function findCartItem(userId: string, productId: string, variantId?: string | null) {
  if (variantId) {
    return prisma.cartItem.findUnique({
      where: { userId_productId_variantId: { userId, productId, variantId } },
    });
  }
  return prisma.cartItem.findFirst({
    where: { userId, productId, variantId: null },
  });
}

export const getCart = async (userId: string) => {
  return prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          sku: true,
          price: true,
          discountPrice: true,
          stockQuantity: true,
          hasVariants: true,
          status: true,
          images: { where: { isPrimary: true }, take: 1 },
          category: { select: { id: true, name: true, slug: true } },
        },
      },
      variant: {
        select: {
          id: true,
          sku: true,
          price: true,
          discountPrice: true,
          stockQuantity: true,
          isActive: true,
          attributes: { select: { name: true, value: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const addToCart = async (
  userId: string,
  productId: string,
  quantity = 1,
  variantId?: string | null,
) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, status: true, stockQuantity: true, hasVariants: true },
  });
  if (!product || product.status !== 'ACTIVE') throw ApiError.badRequest('Sản phẩm không còn được bán');

  // For variant products, validate the variant
  if (product.hasVariants) {
    if (!variantId) throw ApiError.badRequest('Vui lòng chọn biến thể cho sản phẩm này');
    const variant = await prisma.productVariant.findFirst({
      where: { id: variantId, productId, isActive: true },
    });
    if (!variant) throw ApiError.badRequest('Không tìm thấy biến thể hoặc biến thể đã ngừng bán');
    if (variant.stockQuantity < quantity) throw ApiError.badRequest('Biến thể không đủ tồn kho');
  } else {
    if (product.stockQuantity < quantity) throw ApiError.badRequest('Sản phẩm không đủ tồn kho');
  }

  // Check if item already exists
  const existing = await findCartItem(userId, productId, variantId);

  if (existing) {
    return prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: { increment: quantity } },
      include: {
        product: {
          select: { id: true, name: true, price: true, discountPrice: true, stockQuantity: true },
        },
        variant: {
          select: {
            id: true, sku: true, price: true, discountPrice: true, stockQuantity: true,
            attributes: { select: { name: true, value: true } },
          },
        },
      },
    });
  }

  return prisma.cartItem.create({
    data: { userId, productId, variantId: variantId ?? null, quantity },
    include: {
      product: {
        select: { id: true, name: true, price: true, discountPrice: true, stockQuantity: true },
      },
      variant: {
        select: {
          id: true, sku: true, price: true, discountPrice: true, stockQuantity: true,
          attributes: { select: { name: true, value: true } },
        },
      },
    },
  });
};

export const updateCartItem = async (
  userId: string,
  productId: string,
  quantity: number,
  variantId?: string | null,
) => {
  const item = await findCartItem(userId, productId, variantId);
  if (!item) throw ApiError.notFound('Không tìm thấy sản phẩm trong giỏ hàng');

  // Check stock against variant or product
  if (variantId) {
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { stockQuantity: true },
    });
    if (variant && variant.stockQuantity < quantity) {
      throw ApiError.badRequest('Biến thể không đủ tồn kho');
    }
  } else {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stockQuantity: true },
    });
    if (product && product.stockQuantity < quantity) {
      throw ApiError.badRequest('Sản phẩm không đủ tồn kho');
    }
  }

  return prisma.cartItem.update({
    where: { id: item.id },
    data: { quantity },
  });
};

export const removeCartItem = async (
  userId: string,
  productId: string,
  variantId?: string | null,
) => {
  const item = await findCartItem(userId, productId, variantId);
  if (!item) throw ApiError.notFound('Không tìm thấy sản phẩm trong giỏ hàng');

  return prisma.cartItem.delete({
    where: { id: item.id },
  });
};

export const clearCart = async (userId: string) => {
  return prisma.cartItem.deleteMany({ where: { userId } });
};
