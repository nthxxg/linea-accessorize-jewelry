import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma } from '@prisma/client';

const AUTHOR_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
} as const;

// ─── Public: List published posts ────────────────────────────────────────────

export const listPublished = async (query: {
  page?: string;
  limit?: string;
  category?: string;
  search?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.BlogPostWhereInput = { status: 'PUBLISHED' };
  if (query.category) where.category = query.category;
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { excerpt: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      skip,
      take,
      include: { author: { select: AUTHOR_SELECT } },
    }),
    prisma.blogPost.count({ where }),
  ]);

  return { data, total, page, limit };
};

// ─── Public: Get published post by slug ──────────────────────────────────────

export const getBySlug = async (slug: string) => {
  const post = await prisma.blogPost.findUnique({
    where: { slug },
    include: { author: { select: AUTHOR_SELECT } },
  });
  if (!post || post.status !== 'PUBLISHED') {
    throw ApiError.notFound('Không tìm thấy bài viết');
  }
  return post;
};

// ─── Admin: List all posts ───────────────────────────────────────────────────

export const adminList = async (query: {
  page?: string;
  limit?: string;
  status?: string;
  search?: string;
}) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.BlogPostWhereInput = {};
  if (query.status) where.status = query.status as 'DRAFT' | 'PUBLISHED';
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: { author: { select: AUTHOR_SELECT } },
    }),
    prisma.blogPost.count({ where }),
  ]);

  return { data, total, page, limit };
};

// ─── Admin: Get post by ID ──────────────────────────────────────────────────

export const getById = async (id: string) => {
  const post = await prisma.blogPost.findUnique({
    where: { id },
    include: { author: { select: AUTHOR_SELECT } },
  });
  if (!post) throw ApiError.notFound('Không tìm thấy bài viết');
  return post;
};

// ─── Admin: Create post ─────────────────────────────────────────────────────

export const create = async (
  authorId: string,
  data: {
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    coverImage?: string;
    category?: string;
    status?: 'DRAFT' | 'PUBLISHED';
  },
) => {
  const existing = await prisma.blogPost.findUnique({ where: { slug: data.slug } });
  if (existing) throw ApiError.badRequest('Đường dẫn bài viết đã tồn tại');

  return prisma.blogPost.create({
    data: {
      ...data,
      authorId,
      publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
    },
    include: { author: { select: AUTHOR_SELECT } },
  });
};

// ─── Admin: Update post ─────────────────────────────────────────────────────

export const update = async (
  id: string,
  data: {
    title?: string;
    slug?: string;
    excerpt?: string;
    content?: string;
    coverImage?: string;
    category?: string;
    status?: 'DRAFT' | 'PUBLISHED';
  },
) => {
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) throw ApiError.notFound('Không tìm thấy bài viết');

  if (data.slug && data.slug !== post.slug) {
    const existing = await prisma.blogPost.findUnique({ where: { slug: data.slug } });
    if (existing) throw ApiError.badRequest('Đường dẫn bài viết đã tồn tại');
  }

  // Set publishedAt when publishing for the first time
  const updateData: Prisma.BlogPostUpdateInput = { ...data };
  if (data.status === 'PUBLISHED' && post.status === 'DRAFT') {
    updateData.publishedAt = new Date();
  }

  return prisma.blogPost.update({
    where: { id },
    data: updateData,
    include: { author: { select: AUTHOR_SELECT } },
  });
};

// ─── Admin: Delete post ─────────────────────────────────────────────────────

export const remove = async (id: string) => {
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) throw ApiError.notFound('Không tìm thấy bài viết');
  return prisma.blogPost.delete({ where: { id } });
};
