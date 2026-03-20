import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { deleteCloudinaryImage } from '../middlewares/upload.js';
import { Prisma, ProductStatus } from '@prisma/client';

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
  // Staff cannot go DRAFT→ACTIVE directly (must go through approval)
  if (userRole === 'STAFF' && current === 'DRAFT' && next === 'ACTIVE') {
    throw ApiError.badRequest(
      'Staff must submit for approval before activating a product',
    );
  }
}

interface ImageInput {
  url: string;
  publicId?: string;
  altText?: string;
  isPrimary?: boolean;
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
  color?: string;
  material?: string;
  status?: ProductStatus;
  isFeatured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  images?: ImageInput[];
}) => {
  const [existing, category, skuExists] = await Promise.all([
    prisma.product.findUnique({ where: { slug: data.slug } }),
    prisma.category.findUnique({ where: { id: data.categoryId } }),
    data.sku ? prisma.product.findUnique({ where: { sku: data.sku } }) : null,
  ]);

  if (existing) throw ApiError.badRequest('Product slug already exists');
  if (!category) throw ApiError.badRequest('Category not found');
  if (data.sku && skuExists) throw ApiError.badRequest('SKU already exists');

  const { images, ...productData } = data;

  return prisma.product.create({
    data: {
      ...productData,
      price: new Prisma.Decimal(productData.price),
      discountPrice: productData.discountPrice != null ? new Prisma.Decimal(productData.discountPrice) : null,
      costPrice: productData.costPrice != null ? new Prisma.Decimal(productData.costPrice) : null,
      weight: productData.weight != null ? new Prisma.Decimal(productData.weight) : null,
      images: images?.length
        ? { create: images }
        : undefined,
    },
    include: { images: true, category: true },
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
    color?: string;
    material?: string;
    status?: ProductStatus;
    isFeatured?: boolean;
    metaTitle?: string;
    metaDescription?: string;
    images?: ImageInput[];
  },
  userRole?: string,
) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw ApiError.notFound('Product not found');

  // Validate status transition
  if (data.status && data.status !== product.status) {
    validateStatusTransition(product.status, data.status, userRole);
  }

  if (data.slug && data.slug !== product.slug) {
    const existing = await prisma.product.findUnique({ where: { slug: data.slug } });
    if (existing) throw ApiError.badRequest('Product slug already exists');
  }

  if (data.sku && data.sku !== product.sku) {
    const skuExists = await prisma.product.findUnique({ where: { sku: data.sku } });
    if (skuExists) throw ApiError.badRequest('SKU already exists');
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

  // Replace images in a transaction if provided
  if (images) {
    return prisma.$transaction(async (tx) => {
      // Fetch old images for Cloudinary cleanup
      const oldImages = await tx.productImage.findMany({
        where: { productId: id },
        select: { publicId: true },
      });

      await tx.productImage.deleteMany({ where: { productId: id } });
      if (images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((img) => ({ ...img, productId: id })),
        });
      }

      const updated = await tx.product.update({
        where: { id },
        data: updateData,
        include: { images: true, category: true },
      });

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

  return prisma.product.update({
    where: { id },
    data: updateData,
    include: { images: true, category: true },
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
    throw ApiError.badRequest('One or more products not found');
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
  if (!product) throw ApiError.notFound('Product not found');

  // Soft delete
  return prisma.product.update({
    where: { id },
    data: { status: 'DELETED' },
  });
};

export const getProductById = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { displayOrder: 'asc' } },
      category: true,
      variants: { include: { attributes: true }, orderBy: { createdAt: 'asc' } },
    },
  });
  if (!product) throw ApiError.notFound('Product not found');
  return product;
};

export const getProductBySlug = async (slug: string) => {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { displayOrder: 'asc' } },
      category: true,
      reviews: { select: { rating: true } },
      variants: {
        where: { isActive: true },
        include: { attributes: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
  if (!product) throw ApiError.notFound('Product not found');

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
  if (!product) throw ApiError.notFound('Product not found');

  const data = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      status: 'ACTIVE',
    },
    include: {
      images: true,
      category: { select: { id: true, name: true, slug: true } },
      reviews: { select: { rating: true } },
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
  color?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.ProductWhereInput = {};

  // Public listing: only ACTIVE products
  if (!query.status) {
    where.status = 'ACTIVE';
  } else {
    // Admin: filter by specific statuses (pipe-separated)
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

  if (query.material) where.material = { equals: query.material, mode: 'insensitive' };
  if (query.color) where.color = { equals: query.color, mode: 'insensitive' };

  const orderBy = parseSort(query.sort, query.order) || { createdAt: 'desc' as const };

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
    return { ...rest, averageRating, totalReviews };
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
  return listProducts(adminQuery);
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

function parseSort(sort?: string, order?: string): Prisma.ProductOrderByWithRelationInput | undefined {
  if (!sort) return undefined;
  if (SORT_ALIASES[sort]) return SORT_ALIASES[sort];
  const [field, direction] = sort.split(':');
  if (!field) return undefined;
  const dir = (direction || order || 'asc') === 'desc' ? 'desc' : 'asc';
  return { [field]: dir } as Prisma.ProductOrderByWithRelationInput;
}
