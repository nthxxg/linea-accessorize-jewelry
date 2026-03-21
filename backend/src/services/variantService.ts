import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { Prisma } from '@prisma/client';

interface VariantInput {
  sku: string;
  barcode?: string | null;
  price: number;
  discountPrice?: number | null;
  costPrice?: number | null;
  stockQuantity?: number;
  weight?: number | null;
  isActive?: boolean;
  attributes: Array<{ name: string; value: string }>;
}

/** Recalculate Product.stockQuantity as SUM of active variant stocks */
async function rollupProductStock(
  tx: Prisma.TransactionClient,
  productId: string,
) {
  const result = await tx.productVariant.aggregate({
    where: { productId, isActive: true },
    _sum: { stockQuantity: true },
  });
  await tx.product.update({
    where: { id: productId },
    data: { stockQuantity: result._sum.stockQuantity ?? 0 },
  });
}

export { rollupProductStock };

export const listVariants = async (productId: string) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound('Product not found');

  return prisma.productVariant.findMany({
    where: { productId },
    include: { attributes: true },
    orderBy: { createdAt: 'asc' },
  });
};

export const listActiveVariants = async (productId: string) => {
  return prisma.productVariant.findMany({
    where: { productId, isActive: true },
    include: { attributes: true },
    orderBy: { createdAt: 'asc' },
  });
};

export const createVariant = async (productId: string, data: VariantInput) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound('Product not found');

  const skuExists = await prisma.productVariant.findUnique({ where: { sku: data.sku } });
  if (skuExists) throw ApiError.badRequest('Variant SKU already exists');

  return prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.create({
      data: {
        productId,
        sku: data.sku,
        barcode: data.barcode,
        price: new Prisma.Decimal(data.price),
        discountPrice: data.discountPrice != null ? new Prisma.Decimal(data.discountPrice) : null,
        costPrice: data.costPrice != null ? new Prisma.Decimal(data.costPrice) : null,
        stockQuantity: data.stockQuantity ?? 0,
        weight: data.weight != null ? new Prisma.Decimal(data.weight) : null,
        isActive: data.isActive ?? true,
        attributes: {
          create: data.attributes,
        },
      },
      include: { attributes: true },
    });

    // Ensure product is marked as having variants
    if (!product.hasVariants) {
      await tx.product.update({
        where: { id: productId },
        data: { hasVariants: true },
      });
    }

    await rollupProductStock(tx, productId);
    return variant;
  });
};

export const updateVariant = async (
  productId: string,
  variantId: string,
  data: Partial<Omit<VariantInput, 'attributes'>> & { attributes?: Array<{ name: string; value: string }> },
) => {
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
  });
  if (!variant) throw ApiError.notFound('Variant not found');

  if (data.sku && data.sku !== variant.sku) {
    const skuExists = await prisma.productVariant.findUnique({ where: { sku: data.sku } });
    if (skuExists) throw ApiError.badRequest('Variant SKU already exists');
  }

  return prisma.$transaction(async (tx) => {
    const { attributes, price, discountPrice, costPrice, weight, ...rest } = data;

    const updateData: Prisma.ProductVariantUpdateInput = {
      ...rest,
      ...(price != null && { price: new Prisma.Decimal(price) }),
      ...(discountPrice !== undefined && {
        discountPrice: discountPrice != null ? new Prisma.Decimal(discountPrice) : null,
      }),
      ...(costPrice !== undefined && {
        costPrice: costPrice != null ? new Prisma.Decimal(costPrice) : null,
      }),
      ...(weight !== undefined && {
        weight: weight != null ? new Prisma.Decimal(weight) : null,
      }),
    };

    if (attributes) {
      await tx.productVariantAttribute.deleteMany({ where: { variantId } });
      await tx.productVariantAttribute.createMany({
        data: attributes.map((attr) => ({ ...attr, variantId })),
      });
    }

    const updated = await tx.productVariant.update({
      where: { id: variantId },
      data: updateData,
      include: { attributes: true },
    });

    await rollupProductStock(tx, productId);
    return updated;
  });
};

export const deleteVariant = async (productId: string, variantId: string) => {
  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
  });
  if (!variant) throw ApiError.notFound('Variant not found');

  return prisma.$transaction(async (tx) => {
    await tx.productVariant.delete({ where: { id: variantId } });
    await rollupProductStock(tx, productId);

    // If no variants remain, turn off hasVariants flag
    const remaining = await tx.productVariant.count({ where: { productId } });
    if (remaining === 0) {
      await tx.product.update({
        where: { id: productId },
        data: { hasVariants: false },
      });
    }
  });
};

export const bulkDeleteVariants = async (productId: string, variantIds: string[]) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound('Product not found');

  return prisma.$transaction(async (tx) => {
    // Delete attributes first (cascade may not cover all setups)
    await tx.productVariantAttribute.deleteMany({
      where: { variantId: { in: variantIds } },
    });

    const result = await tx.productVariant.deleteMany({
      where: { id: { in: variantIds }, productId },
    });

    await rollupProductStock(tx, productId);

    const remaining = await tx.productVariant.count({ where: { productId } });
    if (remaining === 0) {
      await tx.product.update({
        where: { id: productId },
        data: { hasVariants: false },
      });
    }

    return result.count;
  });
};

/**
 * Auto-generate variant matrix from option axes.
 * E.g., axes = { Size: ["5","6","7"], Material: ["Yellow Gold","Rose Gold"] }
 * → generates 6 variants (cartesian product)
 */
export const generateVariants = async (
  productId: string,
  axes: Record<string, string[]>,
  basePrice?: number,
  baseSku?: string,
) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound('Product not found');

  const keys = Object.keys(axes);
  if (keys.length === 0) throw ApiError.badRequest('At least one option axis is required');

  // Build cartesian product of all axes
  const combinations: Array<Record<string, string>> = [{}];
  for (const key of keys) {
    const values = axes[key];
    const newCombos: Array<Record<string, string>> = [];
    for (const combo of combinations) {
      for (const value of values) {
        newCombos.push({ ...combo, [key]: value });
      }
    }
    combinations.length = 0;
    combinations.push(...newCombos);
  }

  const price = basePrice ?? Number(product.price);
  const skuBase = baseSku ?? product.sku ?? product.slug.toUpperCase().replace(/-/g, '');

  return prisma.$transaction(async (tx) => {
    const created = [];

    for (let i = 0; i < combinations.length; i++) {
      const combo = combinations[i];
      const skuSuffix = Object.values(combo)
        .map((v) => v.replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase())
        .join('-');
      const sku = `${skuBase}-${skuSuffix}`;

      // Skip if SKU already exists
      const exists = await tx.productVariant.findUnique({ where: { sku } });
      if (exists) continue;

      const variant = await tx.productVariant.create({
        data: {
          productId,
          sku,
          price: new Prisma.Decimal(price),
          stockQuantity: 0,
          isActive: true,
          attributes: {
            create: Object.entries(combo).map(([name, value]) => ({ name, value })),
          },
        },
        include: { attributes: true },
      });
      created.push(variant);
    }

    if (created.length > 0) {
      await tx.product.update({
        where: { id: productId },
        data: { hasVariants: true },
      });
      await rollupProductStock(tx, productId);
    }

    return created;
  });
};
