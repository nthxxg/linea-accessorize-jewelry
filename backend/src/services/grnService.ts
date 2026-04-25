import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';
import { rollupProductStock } from './variantService.js';
import { checkAndNotifyLowStock } from './inventoryService.js';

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
  if (!supplier) throw ApiError.notFound('Không tìm thấy nhà cung cấp');

  if (!input.items.length) throw ApiError.badRequest('Phiếu nhập hàng phải có ít nhất một sản phẩm');

  // Validate all products exist
  const productIds = [...new Set(input.items.map(i => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, hasVariants: true },
  });
  const productMap = new Map(products.map(p => [p.id, p]));

  for (const item of input.items) {
    const product = productMap.get(item.productId);
    if (!product) throw ApiError.notFound(`Không tìm thấy sản phẩm ${item.productId}`);
    if (product.hasVariants && !item.variantId) {
      throw ApiError.badRequest(`Sản phẩm ${item.productId} có biến thể — vui lòng chọn biến thể`);
    }
  }

  const totalCost = input.items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
  const year = new Date().getFullYear();
  const prefix = `GRN-${year}-`;

  // Generate GRN code atomically inside a transaction to avoid race conditions
  return prisma.$transaction(async (tx) => {
    const latest = await tx.goodsReceiptNote.findFirst({
      where: { grnCode: { startsWith: prefix } },
      orderBy: { grnCode: 'desc' },
      select: { grnCode: true },
    });
    const nextSeq = latest
      ? parseInt(latest.grnCode.replace(prefix, ''), 10) + 1
      : 1;
    const grnCode = `${prefix}${String(nextSeq).padStart(4, '0')}`;

    return tx.goodsReceiptNote.create({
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
  });
};

// ─── Update GRN (only DRAFT) ───────────────────────────────────────────────

interface UpdateGrnInput {
  supplierId?: string;
  receiptDate?: string;
  referenceNumber?: string;
  notes?: string;
  items?: GrnItemInput[];
}

export const updateGrn = async (id: string, _staffId: string, input: UpdateGrnInput) => {
  const grn = await prisma.goodsReceiptNote.findUnique({ where: { id } });
  if (!grn) throw ApiError.notFound('Không tìm thấy phiếu nhập hàng');
  if (grn.status !== 'DRAFT') throw ApiError.badRequest('Chỉ có thể sửa GRN ở trạng thái DRAFT');

  return prisma.$transaction(async (tx) => {
    let totalCost = Number(grn.totalCost);

    if (input.items !== undefined) {
      // Validate products/variants
      const productIds = [...new Set(input.items.map(i => i.productId))];
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, hasVariants: true },
      });
      const productMap = new Map(products.map(p => [p.id, p]));

      for (const item of input.items) {
        const product = productMap.get(item.productId);
        if (!product) throw ApiError.notFound(`Không tìm thấy sản phẩm ${item.productId}`);
        if (product.hasVariants && !item.variantId) {
          throw ApiError.badRequest(`Sản phẩm ${item.productId} có biến thể — vui lòng chọn biến thể`);
        }
      }

      // Replace items: delete old, create new
      await tx.goodsReceiptNoteItem.deleteMany({ where: { grnId: id } });
      totalCost = input.items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
    }

    return tx.goodsReceiptNote.update({
      where: { id },
      data: {
        ...(input.supplierId !== undefined && { supplierId: input.supplierId }),
        ...(input.receiptDate !== undefined && { receiptDate: new Date(input.receiptDate) }),
        ...(input.referenceNumber !== undefined && { referenceNumber: input.referenceNumber }),
        ...(input.notes !== undefined && { notes: input.notes }),
        ...(input.items !== undefined && {
          totalCost: new Prisma.Decimal(totalCost),
          items: {
            create: input.items.map(i => ({
              productId: i.productId,
              variantId: i.variantId ?? null,
              quantity: i.quantity,
              unitCost: new Prisma.Decimal(i.unitCost),
            })),
          },
        }),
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
  });
};

// ─── Delete GRN (only DRAFT/REJECTED, ADMIN only — middleware enforces role) ──

export const deleteGrn = async (id: string) => {
  const grn = await prisma.goodsReceiptNote.findUnique({
    where: { id },
    select: { status: true },
  });
  if (!grn) throw ApiError.notFound('Không tìm thấy phiếu nhập hàng');
  if (grn.status !== 'DRAFT' && grn.status !== 'REJECTED') {
    throw ApiError.badRequest('Chỉ có thể xoá phiếu ở trạng thái Nháp hoặc Đã từ chối');
  }

  await prisma.goodsReceiptNote.delete({ where: { id } });
  return { success: true };
};

// ─── Confirm GRN (DRAFT → CONFIRMED) ───────────────────────────────────────

export interface ConfirmGrnReceivedItem {
  itemId: string;
  receivedQuantity: number;
}

/**
 * ADMIN xác nhận GRN. Tồn kho được cộng theo `receivedQuantity` (số lượng thực
 * tế nhận về kho), không phải `quantity` (số lượng đặt). Nếu `receivedItems`
 * không truyền (ví dụ bulkImport), mặc định nhận đủ — receivedQuantity =
 * quantity của từng dòng.
 */
export const confirmGrn = async (
  id: string,
  staffId: string,
  receivedItems?: ConfirmGrnReceivedItem[],
) => {
  const grn = await prisma.goodsReceiptNote.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!grn) throw ApiError.notFound('Không tìm thấy phiếu nhập hàng');
  if (grn.status !== 'DRAFT') throw ApiError.badRequest('Chỉ có thể xác nhận phiếu ở trạng thái Nháp');

  // Build itemId → receivedQuantity map. If caller didn't provide, default to
  // ordered quantity (legacy / bulkImport behaviour).
  const receivedMap = new Map<string, number>();
  if (receivedItems && receivedItems.length > 0) {
    const grnItemIds = new Set(grn.items.map(i => i.id));
    for (const r of receivedItems) {
      if (!grnItemIds.has(r.itemId)) {
        throw ApiError.badRequest(`Dòng phiếu nhập "${r.itemId}" không thuộc phiếu này`);
      }
      if (!Number.isInteger(r.receivedQuantity) || r.receivedQuantity < 0) {
        throw ApiError.badRequest('Số lượng nhận thực tế phải là số nguyên không âm');
      }
      receivedMap.set(r.itemId, r.receivedQuantity);
    }
    for (const item of grn.items) {
      if (!receivedMap.has(item.id)) {
        throw ApiError.badRequest(`Thiếu số lượng nhận thực tế cho một dòng sản phẩm`);
      }
    }
  } else {
    for (const item of grn.items) receivedMap.set(item.id, item.quantity);
  }

  return prisma.$transaction(async (tx) => {
    // Validate products/variants are still valid, then update stock + audit
    for (const item of grn.items) {
      const receivedQty = receivedMap.get(item.id)!;

      // Guard: reject if product or variant was deleted since GRN was created
      const productCheck = await tx.product.findUnique({
        where: { id: item.productId },
        select: { status: true, name: true },
      });
      if (productCheck?.status === 'DELETED') {
        throw ApiError.badRequest(`Sản phẩm "${productCheck.name}" đã bị xoá, không thể duyệt phiếu`);
      }
      if (item.variantId) {
        const variantCheck = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          select: { isActive: true },
        });
        if (!variantCheck?.isActive) {
          throw ApiError.badRequest(`Biến thể của sản phẩm đã bị xoá hoặc vô hiệu hoá, không thể duyệt phiếu`);
        }
      }

      // Always persist receivedQuantity on the item so audit/UI reflects what
      // was actually received (including 0).
      await tx.goodsReceiptNoteItem.update({
        where: { id: item.id },
        data: { receivedQuantity: receivedQty },
      });

      // Skip stock mutation + InventoryTransaction when nothing was received.
      if (receivedQty === 0) continue;

      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { increment: receivedQty } },
        });
        await rollupProductStock(tx, item.productId);
      } else {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: receivedQty } },
        });
      }

      await tx.inventoryTransaction.create({
        data: {
          productId: item.productId,
          variantId: item.variantId,
          type: 'IMPORT',
          quantity: receivedQty,
          costPrice: item.unitCost,
          supplierId: grn.supplierId,
          staffId,
          grnId: grn.id,
          reason: `GRN ${grn.grnCode}`,
        },
      });

      await checkAndNotifyLowStock(item.productId);
    }

    // Mark GRN as confirmed
    return tx.goodsReceiptNote.update({
      where: { id },
      data: { status: 'CONFIRMED', confirmedAt: new Date(), confirmedById: staffId },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            variant: { select: { id: true, sku: true } },
          },
        },
        supplier: { select: { id: true, name: true } },
        staff: { select: { id: true, firstName: true, lastName: true } },
        confirmedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  });
};

// ─── Reject GRN (DRAFT → REJECTED) ────────────────────────────────────────

export const rejectGrn = async (id: string, adminUserId: string, reason: string) => {
  const grn = await prisma.goodsReceiptNote.findUnique({
    where: { id },
    select: { status: true },
  });
  if (!grn) throw ApiError.notFound('Không tìm thấy phiếu nhập hàng');
  if (grn.status !== 'DRAFT') {
    throw ApiError.badRequest('Chỉ có thể từ chối phiếu ở trạng thái Nháp');
  }
  return prisma.goodsReceiptNote.update({
    where: { id },
    data: {
      status: 'REJECTED',
      rejectedAt: new Date(),
      rejectedById: adminUserId,
      rejectedReason: reason,
    },
    include: {
      supplier: { select: { id: true, name: true } },
      staff: { select: { id: true, firstName: true, lastName: true } },
      rejectedBy: { select: { id: true, firstName: true, lastName: true } },
    },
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
  if (query.status) where.status = query.status as 'DRAFT' | 'CONFIRMED' | 'REJECTED';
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
        confirmedBy: { select: { id: true, firstName: true, lastName: true } },
        rejectedBy: { select: { id: true, firstName: true, lastName: true } },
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
      confirmedBy: { select: { id: true, firstName: true, lastName: true } },
      rejectedBy: { select: { id: true, firstName: true, lastName: true } },
      inventoryTransactions: { select: { id: true, createdAt: true } },
    },
  });
  if (!grn) throw ApiError.notFound('Không tìm thấy phiếu nhập hàng');
  return grn;
};

// ─── Bulk Import via CSV data ───────────────────────────────────────────────

export const bulkImport = async (
  staffId: string,
  supplierId: string,
  rows: BulkImportRow[],
) => {
  if (!rows.length) throw ApiError.badRequest('Không có dòng dữ liệu nào để nhập');

  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) throw ApiError.notFound('Không tìm thấy nhà cung cấp');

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
        errors.push(`SKU "${row.sku}" là sản phẩm có biến thể — vui lòng dùng SKU biến thể`);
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
      errors.push(`SKU "${row.sku}" không tìm thấy`);
    }
  }

  if (!items.length) {
    throw ApiError.badRequest(`Không có sản phẩm hợp lệ để nhập. Lỗi: ${errors.join('; ')}`);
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
