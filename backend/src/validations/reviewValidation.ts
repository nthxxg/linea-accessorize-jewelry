import { z } from 'zod';

export const createReviewSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Mã sản phẩm là bắt buộc'),
    rating: z.number().int().min(1, 'Đánh giá phải từ 1-5').max(5, 'Đánh giá phải từ 1-5'),
    comment: z.string().optional(),
    images: z.array(z.string().url('URL hình ảnh không hợp lệ')).optional(),
  }),
});

export const updateReviewSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    rating: z.number().int().min(1).max(5).optional(),
    comment: z.string().optional(),
    images: z.array(z.string().url('URL hình ảnh không hợp lệ')).optional(),
  }),
});

export const listReviewsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    minRating: z.string().optional(),
    maxRating: z.string().optional(),
  }),
});
