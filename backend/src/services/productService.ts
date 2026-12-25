import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { deleteCloudinaryImage } from '../middlewares/upload.js';
import { Prisma, ProductStatus } from '@prisma/client';
import { rollupProductStock } from './variantService.js';

// ── Valid status transitions ────────────────────────────────
const VALID_TRANSITIONS: Record<ProductStatus, ProductStatus[]> = {
  DRAFT: ['PENDING_APPROVAL', 'ACTIVE'],
  PENDING_APPROVAL: ['ACTIVE', 'DRAFT'],
  ACTIVE: ['INACTIVE'],
  INACTIVE: ['ACTIVE', 'DRAFT'],
  DELETED: [],
};

function validateStatusTransition(
  current: ProductStatus,
  next: ProductStatus,
  userRole?: string,
) {
  if (current === next) return; // no-op is always valid
  const allowed = VALID_TRANSITIONS[current] ?? [];
  if (!allowed.includes(next)) {
    throw ApiError.badRequest(
      `Cannot transition from ${current} to ${next}`,
    );
  }
  if (userRole === 'STAFF') {
    // Staff cannot publish products (any transition to ACTIVE requires admin)
    if (next === 'ACTIVE') {
      throw ApiError.badRequest('Chỉ admin mới có thể phê duyệt sản phẩm');
    }
    // Staff cannot reject from approval queue (admin review action)
    if (current === 'PENDING_APPROVAL' && next === 'DRAFT') {
      throw ApiError.badRequest(
        'Only admins can reject products from approval',
      );
    }
  }
}

interface ImageInput {
  url: string;
  publicId?: string;
  altText?: string;
  isPrimary?: boolean;
  displayOrder?: number;
  materialId?: string | null;
}

interface MaterialInput {
  value: string;
  label: string;
  colorHex?: string | null;
  displayOrder?: number;
}

interface SizeInput {
  value: string;
  unit?: string;
  displayOrder?: number;
}

export const createProduct = async (data: {
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  categoryId: string;
  price: number;
  discountPrice?: number | null;
  costPrice?: number | null;
  sku?: string | null;
  barcode?: string | null;
  stockQuantity?: number;
  minStockLevel?: number;
  weight?: number | null;
  status?: ProductStatus;
  isFeatured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  images?: ImageInput[];
  materials?: MaterialInput[];
  sizes?: SizeInput[];
}) => {
  const [existing, category, skuExists, nameExists] = await Promise.all([
    prisma.product.findUnique({ where: { slug: data.slug } }),
    prisma.category.findUnique({ where: { id: data.categoryId } }),
    data.sku ? prisma.product.findUnique({ where: { sku: data.sku } }) : null,
    prisma.product.findFirst({ where: { name: { equals: data.name, mode: 'insensitive' } } }),
  ]);

  if (nameExists) throw ApiError.badRequest('Tên sản phẩm đã tồn tại');
  if (existing) throw ApiError.badRequest('Đường dẫn sản phẩm đã tồn tại');
  if (!category) throw ApiError.badRequest('Không tìm thấy danh mục');
  if (data.sku && skuExists) throw ApiError.badRequest('Mã SKU đã tồn tại');

  // Sizes require materials — a product cannot have sizes without materials
  if (data.sizes?.length && !data.materials?.length) {
    throw ApiError.badRequest('Cần có ít nhất 1 chất liệu khi thêm kích cỡ cho sản phẩm');
  }

  const { images, materials, sizes, ...productData } = data;

  // During create, nested materials get auto-generated IDs the frontend can't know.
  // Strip any materialId from images — assignment happens after creation via update.
  const sanitizedImages = images?.map(({ materialId: _ignored, ...rest }) => rest);

  return prisma.product.create({
    data: {
      ...productData,
      price: new Prisma.Decimal(productData.price),
      discountPrice: productData.discountPrice != null ? new Prisma.Decimal(productData.discountPrice) : null,
      costPrice: productData.costPrice != null ? new Prisma.Decimal(productData.costPrice) : null,
      weight: productData.weight != null ? new Prisma.Decimal(productData.weight) : null,
      images: sanitizedImages?.length
        ? { create: sanitizedImages }
        : undefined,
      materials: materials?.length
        ? { create: materials }
        : undefined,
      sizes: sizes?.length
        ? { create: sizes }
        : undefined,
    },
    include: { images: true, category: true, materials: { orderBy: { displayOrder: 'asc' } }, sizes: { orderBy: { displayOrder: 'asc' } } },
  });
};

export const updateProduct = async (
  id: string,
  data: {
    name?: string;
    slug?: string;
    description?: string;
    shortDescription?: string;
    categoryId?: string;
    price?: number;
    discountPrice?: number | null;
    costPrice?: number | null;
    sku?: string | null;
    barcode?: string | null;
    stockQuantity?: number;
    minStockLevel?: number;
    weight?: number | null;
    status?: ProductStatus;
    isFeatured?: boolean;
    metaTitle?: string;
    metaDescription?: string;
    images?: ImageInput[];
  },
  userRole?: string,
) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  // Validate status transition
  if (data.status && data.status !== product.status) {
    validateStatusTransition(product.status, data.status, userRole);
  }

  if (data.name && data.name !== product.name) {
    const nameExists = await prisma.product.findFirst({
      where: { name: { equals: data.name, mode: 'insensitive' }, id: { not: id } },
    });
    if (nameExists) throw ApiError.badRequest('Tên sản phẩm đã tồn tại');
  }

  if (data.slug && data.slug !== product.slug) {
    const existing = await prisma.product.findUnique({ where: { slug: data.slug } });
    if (existing) throw ApiError.badRequest('Đường dẫn sản phẩm đã tồn tại');
  }

  if (data.sku && data.sku !== product.sku) {
    const skuExists = await prisma.product.findUnique({ where: { sku: data.sku } });
    if (skuExists) throw ApiError.badRequest('Mã SKU đã tồn tại');
  }

  const { images, price, discountPrice, costPrice, weight, ...rest } = data;

  const updateData: Prisma.ProductUpdateInput = {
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

  // For variant products, stockQuantity is derived from rollup — never from the request
  if (product.hasVariants) {
    delete (updateData as any).stockQuantity;
  }

  const productInclude = { images: true, category: true, materials: { orderBy: { displayOrder: 'asc' } }, sizes: { orderBy: { displayOrder: 'asc' } } } as const;

  // Replace images in a transaction if provided
  if (images) {
    return prisma.$transaction(async (tx) => {
      // Fetch old images for Cloudinary cleanup
      const oldImages = await tx.productImage.findMany({
        where: { productId: id },
        select: { publicId: true },
      });

      // Validate: any materialId on incoming images must belong to this product.
      // FK only enforces existence, not productId match — defensive check.
      const incomingMaterialIds = Array.from(
        new Set(
          images
            .map((img) => img.materialId)
            .filter((mid): mid is string => typeof mid === 'string' && mid.length > 0),
        ),
      );
      let validMaterialIds = new Set<string>();
      if (incomingMaterialIds.length > 0) {
        const matched = await tx.material.findMany({
          where: { id: { in: incomingMaterialIds }, productId: id },
          select: { id: true },
        });
        validMaterialIds = new Set(matched.map((m) => m.id));
      }

      await tx.productImage.deleteMany({ where: { productId: id } });
      if (images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((img) => ({
            ...img,
            productId: id,
            // Drop materialId if it doesn't belong to this product (silent sanitize)
            materialId:
              img.materialId && validMaterialIds.has(img.materialId)
                ? img.materialId
                : null,
          })),
        });
      }

      const updated = await tx.product.update({
        where: { id },
        data: updateData,
        include: productInclude,
      });

      if (product.hasVariants) {
        await rollupProductStock(tx, id);
      }

      // Only delete images from Cloudinary that are not being retained
      const newPublicIds = new Set(
        images.filter((img) => img.publicId).map((img) => img.publicId),
      );
      const deletePromises = oldImages
        .filter((img) => img.publicId && !newPublicIds.has(img.publicId))
        .map((img) => deleteCloudinaryImage(img.publicId!).catch(() => {}));
      if (deletePromises.length > 0) await Promise.all(deletePromises);

      return updated;
    });
  }

  if (product.hasVariants) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: updateData,
        include: productInclude,
      });
      await rollupProductStock(tx, id);
      return updated;
    });
  }

  return prisma.product.update({
    where: { id },
    data: updateData,
    include: productInclude,
  });
};

export const bulkUpdateStatus = async (
  productIds: string[],
  status: ProductStatus,
  userRole?: string,
) => {
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, status: true },
  });

  if (products.length !== productIds.length) {
    throw ApiError.badRequest('Một hoặc nhiều sản phẩm không tìm thấy');
  }

  // Validate each transition
  for (const product of products) {
    validateStatusTransition(product.status, status, userRole);
  }

  await prisma.product.updateMany({
    where: { id: { in: productIds } },
    data: { status },
  });

  return { count: products.length };
};

export const deleteProduct = async (id: string) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  // Soft delete — append suffix to free unique slug/sku for reuse
  const suffix = `_deleted_${Date.now()}`;
  return prisma.product.update({
    where: { id },
    data: {
      status: 'DELETED',
      slug: `${product.slug}${suffix}`,
      sku: product.sku ? `${product.sku}${suffix}` : null,
    },
  });
};

export const getProductById = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { displayOrder: 'asc' } },
      category: true,
      materials: { orderBy: { displayOrder: 'asc' } },
      sizes: { orderBy: { displayOrder: 'asc' } },
      variants: { include: { attributes: true }, orderBy: { createdAt: 'asc' } },
    },
  });
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');
  return product;
};

// Public lookup by id — mirrors getProductBySlug shape but keys on id.
// Used by reorder + cart self-heal so the customer-facing UI can re-resolve
// a product whose slug has changed since the snapshot was taken.
export const getActiveProductById = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { displayOrder: 'asc' } },
      category: true,
      materials: { orderBy: { displayOrder: 'asc' } },
      sizes: { orderBy: { displayOrder: 'asc' } },
      reviews: { select: { rating: true } },
      variants: {
        where: { isActive: true },
        include: { attributes: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
  if (!product || product.status !== 'ACTIVE') {
    throw ApiError.notFound('Không tìm thấy sản phẩm');
  }

  const ratings = product.reviews;
  const totalReviews = ratings.length;
  const averageRating =
    totalReviews > 0
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

  const { reviews, ...productData } = product;
  return { ...productData, averageRating: Math.round(averageRating * 10) / 10, totalReviews };
};

export const getProductBySlug = async (slug: string) => {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { displayOrder: 'asc' } },
      category: true,
      materials: { orderBy: { displayOrder: 'asc' } },
      sizes: { orderBy: { displayOrder: 'asc' } },
      reviews: { select: { rating: true } },
      variants: {
        where: { isActive: true },
        include: { attributes: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
  if (!product || product.status !== 'ACTIVE' || !product.category?.isActive) {
    throw ApiError.notFound('Không tìm thấy sản phẩm');
  }

  const ratings = product.reviews;
  const totalReviews = ratings.length;
  const averageRating =
    totalReviews > 0
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

  const { reviews, ...productData } = product;
  return { ...productData, averageRating: Math.round(averageRating * 10) / 10, totalReviews };
};

export const getRelatedProducts = async (slug: string, limit = 8) => {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, categoryId: true },
  });
  if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

  const data = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      status: 'ACTIVE',
      category: { isActive: true },
    },
    include: {
      images: true,
      category: { select: { id: true, name: true, slug: true } },
      reviews: { select: { rating: true } },
      materials: {
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        select: { id: true, value: true, label: true, colorHex: true, displayOrder: true },
      },
    },
    take: limit,
  });

  return data.map((p) => {
    const totalReviews = p.reviews.length;
    const averageRating =
      totalReviews > 0
        ? Math.round((p.reviews.reduce((s, r) => s + r.rating, 0) / totalReviews) * 10) / 10
        : 0;
    const { reviews, ...rest } = p;
    return { ...rest, averageRating, totalReviews };
  });
};

export const listProducts = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  sort?: string;
  order?: string;
  categoryId?: string;
  minPrice?: string;
  maxPrice?: string;
  status?: string;
  isFeatured?: string;
  excludeId?: string;
  material?: string;
  onSale?: string;
}, isAdmin = false) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.ProductWhereInput = {};

  // Public listing: only ACTIVE products in ACTIVE categories; query.status is ignored (LQ-107)
  if (!isAdmin || !query.status) {
    where.status = 'ACTIVE';
    where.category = { isActive: true };
  } else {
    // Admin: filter by specific statuses (pipe-separated); admin sees products
    // from inactive categories too (needed for management views).
    const statuses = query.status.split('|') as ProductStatus[];
    where.status = statuses.length === 1 ? statuses[0] : { in: statuses };
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  if (query.categoryId) {
    const categoryIds = query.categoryId.split('|');
    where.categoryId = categoryIds.length === 1 ? categoryIds[0] : { in: categoryIds };
  }

  if (query.minPrice || query.maxPrice) {
    where.price = {};
    if (query.minPrice) where.price.gte = new Prisma.Decimal(query.minPrice);
    if (query.maxPrice) where.price.lte = new Prisma.Decimal(query.maxPrice);
  }

  if (query.isFeatured === 'true') where.isFeatured = true;

  if (query.excludeId) where.id = { not: query.excludeId };

  if (query.material) {
    // Filter param now carries Material.label (canonical identity, deduped across products).
    // Match by label case-insensitive — picks up products regardless of internal `value` variant
    // ("Yellow Gold" vs "Gold" both surface under label="Vàng").
    const labels = query.material.split('|');
    const materialOrConditions: Prisma.ProductWhereInput[] = labels.map((m) => ({
      materials: { some: { label: { equals: m, mode: 'insensitive' as const }, isActive: true } },
    }));
    where.AND = [...(where.AND as Prisma.ProductWhereInput[] ?? []), { OR: materialOrConditions }];
  }

  if (query.onSale === 'true') {
    where.discountPrice = { not: null, gt: new Prisma.Decimal(0) };
  }

  // Public: aliases only — sorting by a raw field would reveal the costPrice order (LQ-103)
  const sort = isAdmin || Object.hasOwn(SORT_ALIASES, query.sort ?? '') ? query.sort : undefined;
  const orderBy = parseSort(sort, query.order) || { createdAt: 'desc' as const };


  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        images: true,
        category: { select: { id: true, name: true, slug: true } },
        reviews: { select: { rating: true } },
        materials: {
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
          select: { id: true, value: true, label: true, colorHex: true, displayOrder: true },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  // Compute average rating per product
  const enriched = data.map((p) => {
    const totalReviews = p.reviews.length;
    const averageRating =
      totalReviews > 0
        ? Math.round((p.reviews.reduce((s, r) => s + r.rating, 0) / totalReviews) * 10) / 10
        : 0;
    const { reviews, ...rest } = p;
    return {
      ...rest,
      price: Number(rest.price),
      discountPrice: rest.discountPrice != null ? Number(rest.discountPrice) : null,
      costPrice: rest.costPrice != null ? Number(rest.costPrice) : null,
      averageRating,
      totalReviews,
    };
  });

  return { data: enriched, total, page, limit };
};

export const listProductsAdmin = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  sort?: string;
  categoryId?: string;
  status?: string;
}) => {
  // Admin listing: all statuses except DELETED by default
  const adminQuery = {
    ...query,
    status: query.status || 'DRAFT|PENDING_APPROVAL|ACTIVE|INACTIVE',
  };
  return listProducts(adminQuery, true);
};

const SORT_ALIASES: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  newest:       { createdAt: 'desc' },
  oldest:       { createdAt: 'asc' },
  price_asc:    { price: 'asc' },
  price_desc:   { price: 'desc' },
  best_selling: { createdAt: 'desc' },
  discount:     { discountPrice: 'asc' },
  name_asc:     { name: 'asc' },
  name_desc:    { name: 'desc' },
};

// ─── Autocomplete ──────────────────────────────────────────────────────────

export const autocomplete = async (q: string, limit = 5) => {
  if (!q || q.length < 2) return [];
  return prisma.product.findMany({
    where: {
      status: 'ACTIVE',
      category: { isActive: true },
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      images: { take: 1, orderBy: { displayOrder: 'asc' }, select: { url: true } },
    },
    take: limit,
    orderBy: { name: 'asc' },
  });
};

function parseSort(sort?: string, order?: string): Prisma.ProductOrderByWithRelationInput | undefined {
  if (!sort) return undefined;
  if (SORT_ALIASES[sort]) return SORT_ALIASES[sort];
  const [field, direction] = sort.split(':');
  if (!field) return undefined;
  const dir = (direction || order || 'asc') === 'desc' ? 'desc' : 'asc';
  return { [field]: dir } as Prisma.ProductOrderByWithRelationInput;
}
