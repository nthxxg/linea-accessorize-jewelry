import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Category name is required').max(100, 'Name must be 100 characters or less'),
    slug: z.string().trim().min(1, 'Slug is required').max(120).regex(slugRegex, 'Slug must be lowercase alphanumeric with hyphens'),
    description: z.string().max(500).optional(),
    imageUrl: z.string().url('Invalid image URL').optional(),
    parentId: z.string().optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1, 'Tên danh mục là bắt buộc').max(100, 'Tên không được vượt quá 100 ký tự').optional(),
    slug: z.string().trim().min(1, 'Slug là bắt buộc').max(120).regex(slugRegex, 'Slug phải là chuỗi alphanumeric viết thường với dấu gạch ngang').optional(),
    description: z.string().max(500).optional(),
    imageUrl: z.string().url('URL hình ảnh không hợp lệ').optional().nullable(),
    parentId: z.string().optional().nullable(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const listCategoriesSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    sort: z.string().optional(),
  }),
});
