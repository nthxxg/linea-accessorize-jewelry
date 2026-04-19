import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';

export const createCategory = async (data: {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  parentId?: string;
  displayOrder?: number;
  isActive?: boolean;
}) => {
  const existing = await prisma.category.findUnique({ where: { slug: data.slug } });
  if (existing) throw ApiError.badRequest('Đường dẫn danh mục đã tồn tại');

  if (data.parentId) {
    const parent = await prisma.category.findUnique({ where: { id: data.parentId } });
    if (!parent) throw ApiError.badRequest('Không tìm thấy danh mục cha');
  }

  return prisma.category.create({ data });
};

export const updateCategory = async (
  id: string,
  data: {
    name?: string;
    slug?: string;
    description?: string;
    imageUrl?: string | null;
    parentId?: string | null;
    displayOrder?: number;
    isActive?: boolean;
  },
) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw ApiError.notFound('Không tìm thấy danh mục');

  if (data.slug && data.slug !== category.slug) {
    const existing = await prisma.category.findUnique({ where: { slug: data.slug } });
    if (existing) throw ApiError.badRequest('Đường dẫn danh mục đã tồn tại');
  }

  if (data.parentId === id) throw ApiError.badRequest('Danh mục không thể là danh mục cha của chính nó');

  return prisma.category.update({ where: { id }, data });
};

export const deleteCategory = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { children: { select: { id: true } }, products: { select: { id: true }, take: 1 } },
  });
  if (!category) throw ApiError.notFound('Không tìm thấy danh mục');
  if (category.children.length > 0) throw ApiError.badRequest('Không thể xóa danh mục đang có danh mục con');
  if (category.products.length > 0) throw ApiError.badRequest('Không thể xóa danh mục đang có sản phẩm');

  return prisma.category.delete({ where: { id } });
};

export const getCategoryById = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { parent: true, children: true },
  });
  if (!category) throw ApiError.notFound('Không tìm thấy danh mục');
  return category;
};

export const listCategories = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  sort?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.CategoryWhereInput = {};
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { slug: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy = parseSort(query.sort) || { displayOrder: 'asc' as const };

  const [data, total] = await Promise.all([
    prisma.category.findMany({ where, orderBy, skip, take, include: { parent: true } }),
    prisma.category.count({ where }),
  ]);

  return { data, total, page, limit };
};

export const getCategoryTree = async () => {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
    include: {
      children: {
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        include: {
          children: {
            where: { isActive: true },
            orderBy: { displayOrder: 'asc' },
          },
        },
      },
    },
  });

  // Return only root-level categories (children are nested)
  return categories.filter((c) => !c.parentId);
};

// Helper to parse sort string like "name:asc" or "createdAt:desc"
function parseSort(sort?: string): Prisma.CategoryOrderByWithRelationInput | undefined {
  if (!sort) return undefined;
  const [field, direction] = sort.split(':');
  if (!field) return undefined;
  const dir = direction === 'desc' ? 'desc' : 'asc';
  return { [field]: dir } as Prisma.CategoryOrderByWithRelationInput;
}
