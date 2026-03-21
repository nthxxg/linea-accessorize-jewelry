import { Request, Response, NextFunction } from 'express';
import * as variantService from '../services/variantService.js';
import { createVariantSchema, updateVariantSchema, generateVariantsSchema, bulkDeleteSchema } from '../validations/variantValidation.js';
import { ApiError } from '../utils/ApiError.js';

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const variants = await variantService.listVariants(req.params.productId);
    res.json({ success: true, data: variants });
  } catch (error) {
    next(error);
  }
};

export const listPublic = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const variants = await variantService.listActiveVariants(req.params.productId);
    res.json({ success: true, data: variants });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createVariantSchema.safeParse({ body: req.body });
    if (!parsed.success) {
      const message = parsed.error.errors.map((e) => e.message).join(', ');
      throw ApiError.badRequest(message);
    }
    const variant = await variantService.createVariant(req.params.productId, parsed.data.body);
    res.status(201).json({ success: true, data: variant });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateVariantSchema.safeParse({ body: req.body });
    if (!parsed.success) {
      const message = parsed.error.errors.map((e) => e.message).join(', ');
      throw ApiError.badRequest(message);
    }
    const variant = await variantService.updateVariant(
      req.params.productId,
      req.params.variantId,
      parsed.data.body,
    );
    res.json({ success: true, data: variant });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await variantService.deleteVariant(req.params.productId, req.params.variantId);
    res.json({ success: true, message: 'Variant deleted' });
  } catch (error) {
    next(error);
  }
};

export const bulkRemove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = bulkDeleteSchema.safeParse({ body: req.body });
    if (!parsed.success) {
      const message = parsed.error.errors.map((e) => e.message).join(', ');
      throw ApiError.badRequest(message);
    }
    const count = await variantService.bulkDeleteVariants(
      req.params.productId,
      parsed.data.body.variantIds,
    );
    res.json({ success: true, message: `${count} variant(s) deleted` });
  } catch (error) {
    next(error);
  }
};

export const generate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = generateVariantsSchema.safeParse({ body: req.body });
    if (!parsed.success) {
      const message = parsed.error.errors.map((e) => e.message).join(', ');
      throw ApiError.badRequest(message);
    }
    const { axes, basePrice, baseSku } = parsed.data.body;
    const variants = await variantService.generateVariants(
      req.params.productId,
      axes,
      basePrice,
      baseSku,
    );
    res.status(201).json({ success: true, data: variants });
  } catch (error) {
    next(error);
  }
};
