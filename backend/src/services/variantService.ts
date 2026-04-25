import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { Prisma } from '@prisma/client';

// Material label/color lookup for auto-creating Material records during variant generation
const MATERIAL_DEFAULTS: Record<string, { label: string; colorHex: string }> = {
  'Yellow Gold': { label: 'Vàng', colorHex: '#D4AF37' },
  'White Gold': { label: 'Vàng trắng', colorHex: '#C0C0C0' },
  'Rose Gold': { label: 'Vàng hồng', colorHex: '#B76E79' },
  'Silver': { label: 'Bạc', colorHex: '#C0C0C0' },
};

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

const serializeVariant = <T extends { price: unknown; discountPrice: unknown; costPrice: unknown; weight: unknown }>(v: T) => ({
  ...v,
  price: Number(v.price),
  discountPrice: v.discountPrice != null ? Number(v.discountPrice) : null,
  costPrice: v.costPrice != null ? Number(v.costPrice) : null,
  weight: v.weight != null ? Number(v.weight) : null,
});

export const listVariants = async (productId: string) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  const variants = await prisma.productVariant.findMany({
    where: { productId },
    include: { attributes: true },
    orderBy: { createdAt: 'asc' },
  });
  return variants.map(serializeVariant);
};

export const listActiveVariants = async (productId: string) => {
  const variants = await prisma.productVariant.findMany({
    where: { productId, isActive: true },
    include: { attributes: true },
    orderBy: { createdAt: 'asc' },
  });
  return variants.map(serializeVariant);
};

export const createVariant = async (productId: string, data: VariantInput) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  const skuExists = await prisma.productVariant.findUnique({ where: { sku: data.sku } });
  if (skuExists) throw ApiError.badRequest('Mã SKU biến thể đã tồn tại');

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
  if (!variant) throw ApiError.notFound('Không tìm thấy biến thể');

  if (data.sku && data.sku !== variant.sku) {
    const skuExists = await prisma.productVariant.findUnique({ where: { sku: data.sku } });
    if (skuExists) throw ApiError.badRequest('Mã SKU biến thể đã tồn tại');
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
  if (!variant) throw ApiError.notFound('Không tìm thấy biến thể');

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
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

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
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  const keys = Object.keys(axes);
  if (keys.length === 0) throw ApiError.badRequest('Cần ít nhất một trục thuộc tính cho biến thể');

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

  // Build candidate SKUs and map them to their attribute combos
  const candidateSkus: string[] = [];
  const comboBySkuMap = new Map<string, Record<string, string>>();
  for (const combo of combinations) {
    const skuSuffix = Object.values(combo)
      .map((v) => v.replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase())
      .join('-');
    const sku = `${skuBase}-${skuSuffix}`;
    candidateSkus.push(sku);
    comboBySkuMap.set(sku, combo);
  }

  // Batch check existing SKUs OUTSIDE the transaction (1 query instead of N)
  const existingVariants = await prisma.productVariant.findMany({
    where: { sku: { in: candidateSkus } },
    select: { sku: true },
  });
  const existingSkuSet = new Set(existingVariants.map((v) => v.sku));

  // Filter to only new SKUs
  const newSkus = candidateSkus.filter((sku) => !existingSkuSet.has(sku));
  if (newSkus.length === 0) return [];

  // Batch create inside a single transaction (~5 queries instead of ~146)
  return prisma.$transaction(async (tx) => {
    // 1. Batch insert all variants at once
    await tx.productVariant.createMany({
      data: newSkus.map((sku) => ({
        productId,
        sku,
        price: new Prisma.Decimal(price),
        stockQuantity: 0,
        isActive: true,
      })),
      skipDuplicates: true,
    });

    // 2. Fetch back the created variants to get their IDs
    const createdVariants = await tx.productVariant.findMany({
      where: { sku: { in: newSkus } },
      select: { id: true, sku: true },
    });

    // 3. Batch insert all variant attributes at once
    const attributeData: Array<{ variantId: string; name: string; value: string }> = [];
    for (const variant of createdVariants) {
      const combo = comboBySkuMap.get(variant.sku);
      if (!combo) continue;
      for (const [name, value] of Object.entries(combo)) {
        attributeData.push({ variantId: variant.id, name, value });
      }
    }
    if (attributeData.length > 0) {
      await tx.productVariantAttribute.createMany({ data: attributeData });
    }

    // 4. Ensure Material/Size records exist for axes used in variant generation
    const materialValues = axes['Material'] ?? [];
    if (materialValues.length > 0) {
      await tx.material.createMany({
        data: materialValues.map((value, i) => ({
          productId,
          value,
          label: MATERIAL_DEFAULTS[value]?.label ?? value,
          colorHex: MATERIAL_DEFAULTS[value]?.colorHex ?? null,
          displayOrder: i,
        })),
        skipDuplicates: true,
      });
    }

    const sizeValues = axes['Size'] ?? [];
    if (sizeValues.length > 0) {
      // Determine unit from the product's category
      const productWithCategory = await tx.product.findUnique({
        where: { id: productId },
        select: { category: { select: { slug: true } } },
      });
      const catSlug = productWithCategory?.category?.slug ?? '';
      const unit = /nhan|ring/i.test(catSlug) ? 'mm' : 'cm';

      await tx.size.createMany({
        data: sizeValues.map((value, i) => ({
          productId,
          value,
          unit,
          displayOrder: i,
        })),
        skipDuplicates: true,
      });
    }

    // 5. Update product flags + stock rollup
    await tx.product.update({
      where: { id: productId },
      data: { hasVariants: true },
    });
    await rollupProductStock(tx, productId);

    // 5. Return full variant data with attributes
    return tx.productVariant.findMany({
      where: { sku: { in: newSkus } },
      include: { attributes: true },
      orderBy: { createdAt: 'asc' },
    });
  });
};
