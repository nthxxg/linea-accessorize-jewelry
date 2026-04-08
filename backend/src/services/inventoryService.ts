import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, InventoryType } from '@prisma/client';
import { rollupProductStock } from './variantService.js';

export const createTransaction = async (
  staffId: string,
  data: {
    productId: string;
    variantId?: string;
    type: InventoryType;
    quantity: number;
    costPrice?: number;
    reason?: string;
    supplierId?: string;
  },
) => {
  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) throw ApiError.notFound('Product not found');

  // For variant products, variantId is required
  if (product.hasVariants && !data.variantId) {
    throw ApiError.badRequest('Variant ID is required for products with variants');
  }

  if (data.variantId) {
    const variant = await prisma.productVariant.findFirst({
      where: { id: data.variantId, productId: data.productId },
    });
    if (!variant) throw ApiError.notFound('Variant not found');
  }

  if (data.supplierId) {
    const supplier = await prisma.supplier.findUnique({ where: { id: data.supplierId } });
    if (!supplier) throw ApiError.notFound('Supplier not found');
  }

  try {
    return await prisma.$transaction(async (tx) => {
      // Update stock based on transaction type
      const stockChange =
        data.type === 'IMPORT' || data.type === 'RETURN_ADD'
          ? Math.abs(data.quantity)
          : data.type === 'EXPORT' || data.type === 'ORDER_DEDUCT'
            ? -Math.abs(data.quantity)
            : data.quantity; // ADJUSTMENT can be positive or negative

      if (data.variantId) {
        // Update variant stock
        await tx.productVariant.update({
          where: { id: data.variantId },
          data: { stockQuantity: { increment: stockChange } },
        });
        // Rollup to product level
        await rollupProductStock(tx, data.productId);
      } else {
        await tx.product.update({
          where: { id: data.productId },
          data: { stockQuantity: { increment: stockChange } },
        });
      }

      return tx.inventoryTransaction.create({
        data: {
          productId: data.productId,
          variantId: data.variantId ?? null,
          type: data.type,
          quantity: stockChange,
          costPrice: data.costPrice != null ? new Prisma.Decimal(data.costPrice) : null,
          reason: data.reason,
          supplierId: data.supplierId,
          staffId,
        },
        include: {
          product: { select: { id: true, name: true, stockQuantity: true } },
          variant: { select: { id: true, sku: true, stockQuantity: true } },
          supplier: { select: { id: true, name: true } },
        },
      });
    });
  } catch (error) {
    // CHECK constraint violation: stock would go negative
    if (error instanceof Prisma.PrismaClientKnownRequestError || (error as any)?.message?.includes('stock_non_negative')) {
      throw ApiError.badRequest('Insufficient stock — quantity exceeds available inventory');
    }
    throw error;
  }
};

export const listTransactions = async (query: {
  page?: string;
  limit?: string;
  productId?: string;
  type?: string;
  supplierId?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.InventoryTransactionWhereInput = {};
  if (query.productId) where.productId = query.productId;
  if (query.type) {
    const types = query.type.split('|') as InventoryType[];
    where.type = types.length === 1 ? types[0] : { in: types };
  }
  if (query.supplierId) where.supplierId = query.supplierId;

  const [data, total] = await Promise.all([
    prisma.inventoryTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        product: { select: { id: true, name: true, sku: true } },
        variant: { select: { id: true, sku: true } },
        supplier: { select: { id: true, name: true } },
        staff: { select: { id: true, firstName: true, lastName: true } },
        order: { select: { id: true, orderCode: true } },
      },
    }),
    prisma.inventoryTransaction.count({ where }),
  ]);

  return { data, total, page, limit };
};

export const getLowStockProducts = async (threshold?: number) => {
  return prisma.product.findMany({
    where: {
      status: { not: 'DELETED' },
      stockQuantity: { lte: prisma.product.fields?.minStockLevel ? undefined : threshold ?? 5 },
    },
    select: {
      id: true,
      name: true,
      slug: true,
      sku: true,
      stockQuantity: true,
      minStockLevel: true,
    },
    orderBy: { stockQuantity: 'asc' },
  });
};

// Low-stock alerts including per-variant alerts
export const getLowStockAlerts = async () => {
  // Product-level alerts (non-variant products)
  const productAlerts = await prisma.$queryRaw<
    Array<{ id: string; name: string; sku: string | null; stockQuantity: number; minStockLevel: number; variantSku: null; variantInfo: null }>
  >`
    SELECT p.id, p.name, p.sku, p."stockQuantity", p."minStockLevel",
           NULL as "variantSku", NULL as "variantInfo"
    FROM products p
    WHERE p.status != 'DELETED'
      AND p."hasVariants" = false
      AND p."stockQuantity" <= p."minStockLevel"
    ORDER BY p."stockQuantity" ASC
  `;

  // Variant-level alerts
  const variantAlerts = await prisma.$queryRaw<
    Array<{ id: string; name: string; sku: string | null; stockQuantity: number; minStockLevel: number; variantSku: string; variantInfo: string }>
  >`
    SELECT p.id, p.name, p.sku, v."stockQuantity", p."minStockLevel",
           v.sku as "variantSku",
           (SELECT string_agg(pva.name || ': ' || pva.value, ', ')
            FROM product_variant_attributes pva WHERE pva."variantId" = v.id) as "variantInfo"
    FROM products p
    JOIN product_variants v ON v."productId" = p.id
    WHERE p.status != 'DELETED'
      AND p."hasVariants" = true
      AND v."isActive" = true
      AND v."stockQuantity" <= p."minStockLevel"
    ORDER BY v."stockQuantity" ASC
  `;

  return [...productAlerts, ...variantAlerts];
};
