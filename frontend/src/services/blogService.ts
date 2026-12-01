import apiClient from './apiClient';
import type { PaginatedResponse, ApiSuccessResponse } from '@/types/api.types';

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  coverImage?: string;
  category?: string;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string;
  };
}

export const blogService = {
  async listPublished(params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
  }): Promise<PaginatedResponse<BlogPost>> {
    const { data } = await apiClient.get<PaginatedResponse<BlogPost>>('/blog', { params });
    return data;
  },

  async getBySlug(slug: string): Promise<BlogPost> {
    const { data } = await apiClient.get<ApiSuccessResponse<BlogPost>>(`/blog/slug/${slug}`);
    return data.data;
  },

  // Admin methods
  async adminList(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<PaginatedResponse<BlogPost>> {
    const { data } = await apiClient.get<PaginatedResponse<BlogPost>>('/blog/admin', { params });
    return data;
  },

  async getById(id: string): Promise<BlogPost> {
    const { data } = await apiClient.get<ApiSuccessResponse<BlogPost>>(`/blog/admin/${id}`);
    return data.data;
  },

  async create(payload: {
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    coverImage?: string;
    category?: string;
    status?: 'DRAFT' | 'PUBLISHED';
  }): Promise<BlogPost> {
    const { data } = await apiClient.post<ApiSuccessResponse<BlogPost>>('/blog', payload);
    return data.data;
  },

  async update(id: string, payload: Partial<BlogPost>): Promise<BlogPost> {
    const { data } = await apiClient.put<ApiSuccessResponse<BlogPost>>(`/blog/${id}`, payload);
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/blog/${id}`);
  },
};
