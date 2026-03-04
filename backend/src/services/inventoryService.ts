import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, InventoryType } from '@prisma/client';

export const createTransaction = async (
  staffId: string,
  data: {
    productId: string;
    type: InventoryType;
    quantity: number;
    costPrice?: number;
    reason?: string;
    supplierId?: string;
  },
) => {
  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) throw ApiError.notFound('Product not found');

  if (data.supplierId) {
    const supplier = await prisma.supplier.findUnique({ where: { id: data.supplierId } });
    if (!supplier) throw ApiError.notFound('Supplier not found');
  }

  return prisma.$transaction(async (tx) => {
    // Update stock based on transaction type
    const stockChange =
      data.type === 'IMPORT' || data.type === 'RETURN_ADD'
        ? Math.abs(data.quantity)
        : data.type === 'EXPORT' || data.type === 'ORDER_DEDUCT'
          ? -Math.abs(data.quantity)
          : data.quantity; // ADJUSTMENT can be positive or negative

    await tx.product.update({
      where: { id: data.productId },
      data: { stockQuantity: { increment: stockChange } },
    });

    return tx.inventoryTransaction.create({
      data: {
        productId: data.productId,
        type: data.type,
        quantity: stockChange,
        costPrice: data.costPrice != null ? new Prisma.Decimal(data.costPrice) : null,
        reason: data.reason,
        supplierId: data.supplierId,
        staffId,
      },
      include: {
        product: { select: { id: true, name: true, stockQuantity: true } },
        supplier: { select: { id: true, name: true } },
      },
    });
  });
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
        supplier: { select: { id: true, name: true } },
        staff: { select: { id: true, firstName: true, lastName: true } },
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
    // Use raw comparison: stockQuantity <= minStockLevel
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

// More precise low-stock query using raw SQL
export const getLowStockAlerts = async () => {
  return prisma.$queryRaw<
    Array<{ id: string; name: string; sku: string | null; stockQuantity: number; minStockLevel: number }>
  >`
    SELECT id, name, sku, "stockQuantity", "minStockLevel"
    FROM products
    WHERE status != 'DELETED'
      AND "stockQuantity" <= "minStockLevel"
    ORDER BY "stockQuantity" ASC
  `;
};
