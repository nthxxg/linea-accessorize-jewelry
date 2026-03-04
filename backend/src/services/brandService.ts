import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';

export const createBrand = async (data: {
  name: string;
  slug: string;
  logoUrl?: string;
  description?: string;
  isActive?: boolean;
}) => {
  const existing = await prisma.brand.findUnique({ where: { slug: data.slug } });
  if (existing) throw ApiError.badRequest('Brand slug already exists');

  return prisma.brand.create({ data });
};

export const updateBrand = async (
  id: string,
  data: {
    name?: string;
    slug?: string;
    logoUrl?: string | null;
    description?: string;
    isActive?: boolean;
  },
) => {
  const brand = await prisma.brand.findUnique({ where: { id } });
  if (!brand) throw ApiError.notFound('Brand not found');

  if (data.slug && data.slug !== brand.slug) {
    const existing = await prisma.brand.findUnique({ where: { slug: data.slug } });
    if (existing) throw ApiError.badRequest('Brand slug already exists');
  }

  return prisma.brand.update({ where: { id }, data });
};

export const deleteBrand = async (id: string) => {
  const brand = await prisma.brand.findUnique({
    where: { id },
    include: { products: { select: { id: true }, take: 1 } },
  });
  if (!brand) throw ApiError.notFound('Brand not found');
  if (brand.products.length > 0) throw ApiError.badRequest('Cannot delete brand with products');

  return prisma.brand.delete({ where: { id } });
};

export const getBrandById = async (id: string) => {
  const brand = await prisma.brand.findUnique({ where: { id } });
  if (!brand) throw ApiError.notFound('Brand not found');
  return brand;
};

export const listBrands = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  sort?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.BrandWhereInput = {};
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { slug: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy = parseSort(query.sort) || { name: 'asc' as const };

  const [data, total] = await Promise.all([
    prisma.brand.findMany({ where, orderBy, skip, take }),
    prisma.brand.count({ where }),
  ]);

  return { data, total, page, limit };
};

function parseSort(sort?: string): Prisma.BrandOrderByWithRelationInput | undefined {
  if (!sort) return undefined;
  const [field, direction] = sort.split(':');
  if (!field) return undefined;
  const dir = direction === 'desc' ? 'desc' : 'asc';
  return { [field]: dir } as Prisma.BrandOrderByWithRelationInput;
}
