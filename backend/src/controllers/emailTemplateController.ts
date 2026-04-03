import { Request, Response } from 'express';
import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

/** GET /api/email-templates — list all templates */
export const list = async (_req: Request, res: Response) => {
  const templates = await prisma.emailTemplate.findMany({
    orderBy: { createdAt: 'asc' },
  });
  res.json({ data: templates });
};

/** GET /api/email-templates/:slug — get a single template */
export const getBySlug = async (req: Request, res: Response) => {
  const template = await prisma.emailTemplate.findUnique({
    where: { slug: req.params.slug },
  });
  if (!template) throw ApiError.notFound('Email template not found');
  res.json(template);
};

/** PUT /api/email-templates/:slug — update template subject, body, or isActive */
export const update = async (req: Request, res: Response) => {
  const { slug } = req.params;
  const { subject, body, isActive } = req.body;

  const existing = await prisma.emailTemplate.findUnique({ where: { slug } });
  if (!existing) throw ApiError.notFound('Email template not found');

  const updated = await prisma.emailTemplate.update({
    where: { slug },
    data: {
      ...(subject !== undefined && { subject }),
      ...(body !== undefined && { body }),
      ...(isActive !== undefined && { isActive }),
    },
  });

  res.json(updated);
};
