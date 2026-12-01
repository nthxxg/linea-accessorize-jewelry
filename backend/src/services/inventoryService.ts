import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, InventoryType, ProductStatus } from '@prisma/client';
import { rollupProductStock } from './variantService.js';
import { createBulkNotifications } from './notificationService.js';

// ─── Stock Overview (for inventory management page) ─────────────────────────

export const getStockOverview = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  status?: string;     // 'ACTIVE' | 'ACTIVE,DRAFT' | 'DRAFT' | undefined (default = all non-DELETED)
  stockLevel?: string; // 'low' | 'out' | 'in' — filter by stock vs minStockLevel
  categoryId?: string; // filter by category
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  // ── Path A: No stockLevel filter → Prisma ORM (backward compat) ───────────
  if (!query.stockLevel) {
    const where: Prisma.ProductWhereInput = query.status
      ? { status: { in: query.status.split(',') as ProductStatus[] } }
      : { status: { not: 'DELETED' } };
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { sku: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          sku: true,
          stockQuantity: true,
          minStockLevel: true,
          costPrice: true,
          hasVariants: true,
          images: { select: { url: true }, take: 1, where: { variantId: null } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    const data = products.map((p) => ({
      id: p.id,
      productId: p.id,
      productName: p.name,
      sku: p.sku ?? '',
      stockQuantity: p.stockQuantity,
      minStockLevel: p.minStockLevel,
      costPrice: p.costPrice ? Number(p.costPrice) : null,
      hasVariants: p.hasVariants,
      imageUrl: p.images[0]?.url ?? null,
    }));

    return { data, total, page, limit };
  }

  // ── Path B: stockLevel filter → $queryRaw (column-vs-column comparison) ────
  // Prisma ORM cannot compare two columns in a WHERE clause, so we use raw SQL.
  const conditions: Prisma.Sql[] = [];

  // ProductStatus filter
  if (query.status) {
    const statusList = query.status.split(',');
    if (statusList.length === 1) {
      conditions.push(Prisma.sql`p.status::text = ${statusList[0]}`);
    } else {
      conditions.push(
        Prisma.sql`(${Prisma.join(statusList.map((s) => Prisma.sql`p.status::text = ${s}`), ' OR ')})`,
      );
    }
  } else {
    conditions.push(Prisma.sql`p.status::text != ${'DELETED'}`);
  }

  // Stock level filter (cross-column comparison)
  // Định nghĩa chuẩn: out=0, low=0<stock<=min, in=stock>min
  if (query.stockLevel === 'out') {
    conditions.push(Prisma.sql`p."stockQuantity" = 0`);
  } else if (query.stockLevel === 'low') {
    conditions.push(Prisma.sql`p."stockQuantity" > 0 AND p."stockQuantity" <= p."minStockLevel"`);
  } else if (query.stockLevel === 'in') {
    conditions.push(Prisma.sql`p."stockQuantity" > p."minStockLevel"`);
  }

  // Search filter
  if (query.search) {
    conditions.push(
      Prisma.sql`(p.name ILIKE ${'%' + query.search + '%'} OR p.sku ILIKE ${'%' + query.search + '%'})`,
    );
  }

  // Category filter
  if (query.categoryId) {
    conditions.push(Prisma.sql`p."categoryId" = ${query.categoryId}`);
  }

  const whereClause = Prisma.join(conditions, ' AND ');

  type RawProduct = {
    id: string;
    name: string;
    sku: string | null;
    stockQuantity: number;
    minStockLevel: number;
    costPrice: string | null;
    hasVariants: boolean;
    imageUrl: string | null;
  };

  const [products, countRows] = await Promise.all([
    prisma.$queryRaw<RawProduct[]>`
      SELECT p.id, p.name, p.sku,
             p."stockQuantity", p."minStockLevel", p."costPrice", p."hasVariants",
             (SELECT url FROM product_images
              WHERE "productId" = p.id AND "variantId" IS NULL
              LIMIT 1) AS "imageUrl"
      FROM products p
      WHERE ${whereClause}
      ORDER BY p.name ASC
      LIMIT ${take} OFFSET ${skip}
    `,
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) AS count FROM products p WHERE ${whereClause}
    `,
  ]);

  const total = Number(countRows[0]?.count ?? 0);
  const data = products.map((p) => ({
    id: p.id,
    productId: p.id,
    productName: p.name,
    sku: p.sku ?? '',
    stockQuantity: Number(p.stockQuantity),
    minStockLevel: Number(p.minStockLevel),
    costPrice: p.costPrice ? Number(p.costPrice) : null,
    hasVariants: p.hasVariants,
    imageUrl: p.imageUrl ?? null,
  }));

  return { data, total, page, limit };
};

// ─── Low Stock Notification Helper ─────────────────────────────────────────

export const checkAndNotifyLowStock = async (productId: string) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, name: true, stockQuantity: true, minStockLevel: true },
  });
  if (!product) return;

  const isLow = product.stockQuantity > 0 && product.stockQuantity <= product.minStockLevel;
  const isOut = product.stockQuantity <= 0;
  if (!isLow && !isOut) return;

  const staffUsers = await prisma.user.findMany({
    where: { role: { in: ['ADMIN', 'STAFF'] }, isActive: true },
    select: { id: true },
  });
  if (staffUsers.length === 0) return;

  const title = isOut
    ? `Hết hàng: ${product.name}`
    : `Sắp hết hàng: ${product.name}`;
  const message = isOut
    ? `Sản phẩm đã hết hàng, cần nhập hàng ngay.`
    : `Tồn kho còn ${product.stockQuantity} (ngưỡng cảnh báo: ${product.minStockLevel}).`;

  await createBulkNotifications(
    staffUsers.map((u) => u.id),
    { type: 'LOW_STOCK', title, message, linkUrl: `/quan-tri/kho-hang` },
  );
};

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
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  // For variant products, variantId is required
  if (product.hasVariants && !data.variantId) {
    throw ApiError.badRequest('Sản phẩm này có biến thể, vui lòng chọn biến thể cụ thể');
  }

  if (data.variantId) {
    const variant = await prisma.productVariant.findFirst({
      where: { id: data.variantId, productId: data.productId },
    });
    if (!variant) throw ApiError.notFound('Không tìm thấy biến thể');
  }

  if (data.supplierId) {
    const supplier = await prisma.supplier.findUnique({ where: { id: data.supplierId } });
    if (!supplier) throw ApiError.notFound('Không tìm thấy nhà cung cấp');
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
      throw ApiError.badRequest('Số lượng điều chỉnh vượt quá tồn kho hiện có');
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

// ─── Inventory Stats (aggregate counts at product-level) ─────────────────────

export const getInventoryStats = async () => {
  const rows = await prisma.$queryRaw<Array<{
    totalSKU: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
    totalValue: string | null;
  }>>`
    SELECT
      COUNT(*)::int                                                                              AS "totalSKU",
      SUM(CASE WHEN "stockQuantity" > "minStockLevel" THEN 1 ELSE 0 END)::int                 AS "inStock",
      SUM(CASE WHEN "stockQuantity" > 0 AND "stockQuantity" <= "minStockLevel" THEN 1 ELSE 0 END)::int AS "lowStock",
      SUM(CASE WHEN "stockQuantity" = 0 THEN 1 ELSE 0 END)::int                               AS "outOfStock",
      SUM("stockQuantity" * COALESCE("costPrice", 0))                                           AS "totalValue"
    FROM products
    WHERE status::text != 'DELETED'
  `;
  const r = rows[0];
  return {
    totalSKU: Number(r.totalSKU),
    inStock: Number(r.inStock),
    lowStock: Number(r.lowStock),
    outOfStock: Number(r.outOfStock),
    totalValue: r.totalValue ? Number(r.totalValue) : 0,
  };
};

// Low-stock alerts including per-variant alerts
export const getLowStockAlerts = async () => {
  type RawAlert = {
    id: string;
    variantId: string | null;
    name: string;
    sku: string | null;
    stockQuantity: number;
    minStockLevel: number;
    hasVariants: boolean;
    variantSku: string | null;
    variantInfo: string | null;
    imageUrl: string | null;
  };

  // Product-level alerts (non-variant products)
  const productAlerts = await prisma.$queryRaw<RawAlert[]>`
    SELECT p.id, NULL::text as "variantId",
           p.name, p.sku, p."stockQuantity", p."minStockLevel", p."hasVariants",
           NULL::text as "variantSku", NULL::text as "variantInfo",
           (SELECT url FROM product_images
            WHERE "productId" = p.id AND "variantId" IS NULL
            LIMIT 1) AS "imageUrl"
    FROM products p
    WHERE p.status != 'DELETED'
      AND p."hasVariants" = false
      AND p."stockQuantity" <= p."minStockLevel"
    ORDER BY p."stockQuantity" ASC
  `;

  // Variant-level alerts
  const variantAlerts = await prisma.$queryRaw<RawAlert[]>`
    SELECT p.id, v.id as "variantId",
           p.name, p.sku, v."stockQuantity", p."minStockLevel", p."hasVariants",
           v.sku as "variantSku",
           (SELECT string_agg(pva.name || ': ' || pva.value, ', ')
            FROM product_variant_attributes pva WHERE pva."variantId" = v.id) as "variantInfo",
           (SELECT url FROM product_images
            WHERE "productId" = p.id AND "variantId" IS NULL
            LIMIT 1) AS "imageUrl"
    FROM products p
    JOIN product_variants v ON v."productId" = p.id
    WHERE p.status != 'DELETED'
      AND p."hasVariants" = true
      AND v."isActive" = true
      AND v."stockQuantity" <= p."minStockLevel"
    ORDER BY v."stockQuantity" ASC
  `;

  return [...productAlerts, ...variantAlerts].map((r) => ({
    // Row identifier: variant.id cho variant rows, product.id cho non-variant rows.
    // Ensure that each row in the response has a unique ID → React keys do not overlap.
    id: r.variantId ?? r.id,
    productId: r.id,
    variantId: r.variantId,
    productName: r.name,
    sku: r.variantSku ?? r.sku ?? '',
    stockQuantity: Number(r.stockQuantity),
    minStockLevel: Number(r.minStockLevel),
    hasVariants: r.hasVariants,
    imageUrl: r.imageUrl ?? null,
    variantInfo: r.variantInfo ?? null,
  }));
};
