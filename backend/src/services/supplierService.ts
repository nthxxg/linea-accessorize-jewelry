import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';

export const createSupplier = async (data: {
  name: string;
  taxCode?: string;
  address?: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  paymentTerms?: string;
  isActive?: boolean;
}) => {
  return prisma.supplier.create({ data });
};

export const updateSupplier = async (
  id: string,
  data: {
    name?: string;
    taxCode?: string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    contactPerson?: string | null;
    paymentTerms?: string | null;
    isActive?: boolean;
  },
) => {
  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) throw ApiError.notFound('Không tìm thấy nhà cung cấp');

  return prisma.supplier.update({ where: { id }, data });
};

export const deleteSupplier = async (id: string) => {
  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: { inventoryTransactions: { select: { id: true }, take: 1 } },
  });
  if (!supplier) throw ApiError.notFound('Không tìm thấy nhà cung cấp');
  if (supplier.inventoryTransactions.length > 0) {
    throw ApiError.badRequest('Không thể xóa nhà cung cấp đang có phiếu nhập hàng');
  }

  return prisma.supplier.delete({ where: { id } });
};

export const getSupplierById = async (id: string) => {
  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) throw ApiError.notFound('Không tìm thấy nhà cung cấp');
  return supplier;
};

export const listSuppliers = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  sort?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.SupplierWhereInput = {};
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { contactPerson: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy = parseSort(query.sort) || { name: 'asc' as const };

  const [data, total] = await Promise.all([
    prisma.supplier.findMany({ where, orderBy, skip, take }),
    prisma.supplier.count({ where }),
  ]);

  return { data, total, page, limit };
};

function parseSort(sort?: string): Prisma.SupplierOrderByWithRelationInput | undefined {
  if (!sort) return undefined;
  const [field, direction] = sort.split(':');
  if (!field) return undefined;
  const dir = direction === 'desc' ? 'desc' : 'asc';
  return { [field]: dir } as Prisma.SupplierOrderByWithRelationInput;
}
