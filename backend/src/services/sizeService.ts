import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

export const createSize = async (data: {
  productId: string;
  value: string;
  unit?: string;
  displayOrder?: number;
  isActive?: boolean;
}) => {
  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) throw ApiError.badRequest('Không tìm thấy sản phẩm');

  const existing = await prisma.size.findUnique({
    where: { productId_value: { productId: data.productId, value: data.value } },
  });
  if (existing) throw ApiError.badRequest('Giá trị kích cỡ đã tồn tại trong sản phẩm này');

  return prisma.size.create({ data, include: { product: true } });
};

export const updateSize = async (
  id: string,
  data: {
    value?: string;
    unit?: string;
    displayOrder?: number;
    isActive?: boolean;
  },
) => {
  const size = await prisma.size.findUnique({ where: { id } });
  if (!size) throw ApiError.notFound('Không tìm thấy kích cỡ');

  if (data.value && data.value !== size.value) {
    const existing = await prisma.size.findUnique({
      where: { productId_value: { productId: size.productId, value: data.value } },
    });
    if (existing) throw ApiError.badRequest('Giá trị kích cỡ đã tồn tại trong sản phẩm này');
  }

  return prisma.size.update({ where: { id }, data, include: { product: true } });
};

export const deleteSize = async (id: string) => {
  const size = await prisma.size.findUnique({ where: { id } });
  if (!size) throw ApiError.notFound('Không tìm thấy kích cỡ');

  // Check if any variant attributes of THIS product reference this size value
  const usageCount = await prisma.productVariantAttribute.count({
    where: {
      name: 'Size',
      value: size.value,
      variant: { productId: size.productId },
    },
  });
  if (usageCount > 0) {
    throw ApiError.badRequest(`Không thể xóa — kích cỡ đang được sử dụng bởi ${usageCount} biến thể sản phẩm`);
  }

  return prisma.size.delete({ where: { id } });
};

export const getSizeById = async (id: string) => {
  const size = await prisma.size.findUnique({ where: { id }, include: { product: true } });
  if (!size) throw ApiError.notFound('Không tìm thấy kích cỡ');
  return size;
};

export const listSizes = async (query: { productId?: string; active?: string }) => {
  const where: { productId?: string; isActive?: boolean } = {};
  if (query.productId) where.productId = query.productId;
  if (query.active === 'true') where.isActive = true;
  if (query.active === 'false') where.isActive = false;

  return prisma.size.findMany({
    where,
    orderBy: [{ productId: 'asc' }, { displayOrder: 'asc' }],
    include: { product: true },
  });
};
