import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';
import { rollupProductStock } from './variantService.js';

// ─── Types ──────────────────────────────────────────────────────────────────

interface GrnItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
  unitCost: number;
}

interface CreateGrnInput {
  supplierId: string;
  receiptDate: string;
  referenceNumber?: string;
  notes?: string;
  items: GrnItemInput[];
}

interface BulkImportRow {
  sku: string;
  quantity: number;
  costPrice?: number;
}

// ─── Create GRN (as DRAFT) ─────────────────────────────────────────────────

export const createGrn = async (staffId: string, input: CreateGrnInput) => {
  const supplier = await prisma.supplier.findUnique({ where: { id: input.supplierId } });
  if (!supplier) throw ApiError.notFound('Supplier not found');

  if (!input.items.length) throw ApiError.badRequest('At least one item is required');

  // Validate all products exist
  const productIds = [...new Set(input.items.map(i => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, hasVariants: true },
  });
  const productMap = new Map(products.map(p => [p.id, p]));

  for (const item of input.items) {
    const product = productMap.get(item.productId);
    if (!product) throw ApiError.notFound(`Product ${item.productId} not found`);
    if (product.hasVariants && !item.variantId) {
      throw ApiError.badRequest(`Variant ID required for product ${item.productId}`);
    }
  }

  // Generate GRN code
  const year = new Date().getFullYear();
  const count = await prisma.goodsReceiptNote.count({
    where: { grnCode: { startsWith: `GRN-${year}-` } },
  });
  const grnCode = `GRN-${year}-${String(count + 1).padStart(4, '0')}`;

  const totalCost = input.items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);

  return prisma.goodsReceiptNote.create({
    data: {
      grnCode,
      supplierId: input.supplierId,
      staffId,
      receiptDate: new Date(input.receiptDate),
      referenceNumber: input.referenceNumber,
      notes: input.notes,
      totalCost: new Prisma.Decimal(totalCost),
      items: {
        create: input.items.map(i => ({
          productId: i.productId,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
          unitCost: new Prisma.Decimal(i.unitCost),
        })),
      },
    },
    include: {
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true } },
          variant: { select: { id: true, sku: true } },
        },
      },
      supplier: { select: { id: true, name: true } },
      staff: { select: { id: true, firstName: true, lastName: true } },
    },
  });
};

// ─── Confirm GRN (DRAFT → CONFIRMED) ───────────────────────────────────────

export const confirmGrn = async (id: string, staffId: string) => {
  const grn = await prisma.goodsReceiptNote.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!grn) throw ApiError.notFound('GRN not found');
  if (grn.status === 'CONFIRMED') throw ApiError.badRequest('GRN is already confirmed');

  return prisma.$transaction(async (tx) => {
    // Create inventory transactions and update stock for each item
    for (const item of grn.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { increment: item.quantity } },
        });
        await rollupProductStock(tx, item.productId);
      } else {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }

      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          variantId: item.variantId,
          type: 'IMPORT',
          quantity: item.quantity,
          costPrice: item.unitCost,
          supplierId: grn.supplierId,
          staffId,
          grnId: grn.id,
          reason: `GRN ${grn.grnCode}`,
        },
      });
    }

    // Mark GRN as confirmed
    return tx.goodsReceiptNote.update({
      where: { id },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            variant: { select: { id: true, sku: true } },
          },
        },
        supplier: { select: { id: true, name: true } },
        staff: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  });
};

// ─── List GRNs ──────────────────────────────────────────────────────────────

export const listGrns = async (query: {
  page?: string;
  limit?: string;
  status?: string;
  search?: string;
  supplierId?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.GoodsReceiptNoteWhereInput = {};
  if (query.status) where.status = query.status as 'DRAFT' | 'CONFIRMED';
  if (query.supplierId) where.supplierId = query.supplierId;
  if (query.search) {
    where.OR = [
      { grnCode: { contains: query.search, mode: 'insensitive' } },
      { supplier: { name: { contains: query.search, mode: 'insensitive' } } },
      { referenceNumber: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.goodsReceiptNote.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        supplier: { select: { id: true, name: true } },
        staff: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.goodsReceiptNote.count({ where }),
  ]);

  return { data, total, page, limit };
};

// ─── Get GRN Detail ─────────────────────────────────────────────────────────

export const getGrnDetail = async (id: string) => {
  const grn = await prisma.goodsReceiptNote.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true } },
          variant: { select: { id: true, sku: true } },
        },
      },
      supplier: { select: { id: true, name: true } },
      staff: { select: { id: true, firstName: true, lastName: true } },
      inventoryTransactions: { select: { id: true, createdAt: true } },
    },
  });
  if (!grn) throw ApiError.notFound('GRN not found');
  return grn;
};

// ─── Bulk Import via CSV data ───────────────────────────────────────────────

export const bulkImport = async (
  staffId: string,
  supplierId: string,
  rows: BulkImportRow[],
) => {
  if (!rows.length) throw ApiError.badRequest('No rows to import');

  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) throw ApiError.notFound('Supplier not found');

  // Resolve SKUs to product/variant IDs
  const skus = rows.map(r => r.sku);

  // Check product SKUs first
  const products = await prisma.product.findMany({
    where: { sku: { in: skus } },
    select: { id: true, sku: true, hasVariants: true },
  });
  const productBysku = new Map(products.map(p => [p.sku!, p]));

  // Check variant SKUs for unresolved
  const unresolvedSkus = skus.filter(s => !productBysku.has(s));
  const variants = unresolvedSkus.length > 0
    ? await prisma.productVariant.findMany({
        where: { sku: { in: unresolvedSkus } },
        select: { id: true, sku: true, productId: true },
      })
    : [];
  const variantBySku = new Map(variants.map(v => [v.sku, v]));

  // Build GRN items
  const items: GrnItemInput[] = [];
  const errors: string[] = [];

  for (const row of rows) {
    const product = productBysku.get(row.sku);
    const variant = variantBySku.get(row.sku);

    if (product) {
      if (product.hasVariants) {
        errors.push(`SKU "${row.sku}" is a variant product — use variant SKU instead`);
        continue;
      }
      items.push({
        productId: product.id,
        quantity: row.quantity,
        unitCost: row.costPrice ?? 0,
      });
    } else if (variant) {
      items.push({
        productId: variant.productId,
        variantId: variant.id,
        quantity: row.quantity,
        unitCost: row.costPrice ?? 0,
      });
    } else {
      errors.push(`SKU "${row.sku}" not found`);
    }
  }

  if (!items.length) {
    throw ApiError.badRequest(`No valid items to import. Errors: ${errors.join('; ')}`);
  }

  // Create a GRN and auto-confirm it
  const grn = await createGrn(staffId, {
    supplierId,
    receiptDate: new Date().toISOString(),
    referenceNumber: `BULK-${Date.now()}`,
    notes: `Bulk import of ${items.length} items`,
    items,
  });

  const confirmed = await confirmGrn(grn.id, staffId);

  return {
    grn: confirmed,
    imported: items.length,
    errors,
    total: rows.length,
  };
};
