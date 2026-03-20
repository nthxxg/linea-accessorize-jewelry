/**
 * Pagination Helper
 *
 * Standardizes paginated API responses across all list endpoints.
 * Matches the PaginatedResponse<T> type defined in the frontend (src/types/api.ts).
 *
 * Usage in controllers (Phase 2+):
 *   const { skip, take, page, limit } = parsePagination(req.query);
 *   const [products, total] = await Promise.all([
 *     prisma.product.findMany({ skip, take }),
 *     prisma.product.count(),
 *   ]);
 *   res.json(paginatedResponse(products, total, page, limit));
 *
 * FIX: This file was empty — populated with pagination utilities
 */

/**
 * Parse page & limit from query string with safe defaults
 * Prevents excessively large page sizes (max 100 items per page)
 */
export const parsePagination = (query: { page?: string; limit?: string }) => {
  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10) || 20));
  const skip = (page - 1) * limit;

  return { page, limit, skip, take: limit };
};

/**
 * Format a standardized paginated response object
 * Frontend expects this shape (see src/types/api.ts → PaginatedResponse<T>)
 */
export const paginatedResponse = <T>(
  data: T[],
  total: number,
  page: number,
  limit: number
) => {
  return {
    success: true,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};
