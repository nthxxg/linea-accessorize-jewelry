/**
 * Common/Shared Types
 *
 * Reusable type definitions used across multiple modules.
 * Keeps type definitions DRY and consistent.
 *
 * FIX: This file was empty — populated with shared types
 */

/** Standard API success response wrapper */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/** Standard API error response */
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: { field: string; message: string }[];
  stack?: string;
}

/** Paginated response (matches frontend src/types/api.ts → PaginatedResponse) */
export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/** Sort direction for list queries */
export type SortOrder = 'asc' | 'desc';
