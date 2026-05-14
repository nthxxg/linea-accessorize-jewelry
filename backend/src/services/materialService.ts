import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { rollupProductStock } from './variantService.js';

export const createMaterial = async (data: {
  productId: string;
  value: string;
  label: string;
  colorHex?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}) => {
  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) throw ApiError.badRequest('Không tìm thấy sản phẩm');

  const existing = await prisma.material.findUnique({
    where: { productId_value: { productId: data.productId, value: data.value } },
  });
  if (existing) throw ApiError.badRequest('Tên chất liệu đã tồn tại trong sản phẩm này');

  return prisma.material.create({ data, include: { product: true } });
};

export const updateMaterial = async (
  id: string,
  data: {
    value?: string;
    label?: string;
    colorHex?: string | null;
    displayOrder?: number;
    isActive?: boolean;
  },
) => {
  const material = await prisma.material.findUnique({ where: { id } });
  if (!material) throw ApiError.notFound('Không tìm thấy chất liệu');

  if (data.value && data.value !== material.value) {
    const existing = await prisma.material.findUnique({
      where: { productId_value: { productId: material.productId, value: data.value } },
    });
    if (existing) throw ApiError.badRequest('Tên chất liệu đã tồn tại trong sản phẩm này');
  }

  return prisma.material.update({ where: { id }, data, include: { product: true } });
};

export const deleteMaterial = async (id: string) => {
  const material = await prisma.material.findUnique({ where: { id } });
  if (!material) throw ApiError.notFound('Không tìm thấy chất liệu');

  const materialValue = material.value;
  const productId = material.productId;

  return prisma.$transaction(async (tx) => {
    // Delete variants of THIS product that reference this material
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { hasVariants: true },
    });

    if (product?.hasVariants) {
      const variantsToDelete = await tx.productVariant.findMany({
        where: {
          productId,
          attributes: { some: { name: 'Material', value: materialValue } },
        },
        select: { id: true },
      });

      if (variantsToDelete.length > 0) {
        await tx.productVariant.deleteMany({
          where: { id: { in: variantsToDelete.map((v) => v.id) } },
        });
        await rollupProductStock(tx as any, productId);
      }
    }

    // Delete the material record
    return tx.material.delete({ where: { id } });
  });
};

export const getMaterialById = async (id: string) => {
  const material = await prisma.material.findUnique({ where: { id }, include: { product: true } });
  if (!material) throw ApiError.notFound('Không tìm thấy chất liệu');
  return material;
};

export const listMaterials = async (query: { productId?: string; active?: string }) => {
  const where: { productId?: string; isActive?: boolean } = {};
  if (query.productId) where.productId = query.productId;
  if (query.active === 'true') where.isActive = true;
  if (query.active === 'false') where.isActive = false;

  return prisma.material.findMany({
    where,
    orderBy: [{ productId: 'asc' }, { displayOrder: 'asc' }],
    include: { product: true },
  });
};

/** Return distinct material options across all active products (for public filter UI). */
export const getDistinctMaterials = async () => {
  // Material is per-product, so the same conceptual color (label="Vàng") can have different `value`
  // strings ("Yellow Gold" vs "Gold") across products. Prisma `distinct: ['value']` would surface
  // them as separate rows. Dedupe by normalized label (canonical identity) in JS instead.
  const rows = await prisma.material.findMany({
    where: { isActive: true, product: { status: 'ACTIVE', category: { isActive: true } } },
    select: { label: true, colorHex: true },
    orderBy: [{ displayOrder: 'asc' }, { label: 'asc' }],
  });

  const seen = new Map<string, { label: string; colorHex: string | null }>();
  for (const r of rows) {
    const key = r.label.trim().toLowerCase();
    if (!seen.has(key)) seen.set(key, { label: r.label, colorHex: r.colorHex });
  }
  return Array.from(seen.values());
};
