import { Request, Response, NextFunction } from 'express';
import * as productService from '../services/productService.js';
import { paginatedResponse } from '../utils/pagination.js';
import { uploadProductImage as uploadProductImageToCloudinary } from '../middlewares/upload.js';
import { ApiError } from '../utils/ApiError.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await productService.deleteProduct(req.params.id);
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.getProductById(req.params.id);
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const getBySlug = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.getProductBySlug(req.params.slug);
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const getRelated = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await productService.getRelatedProducts(req.params.slug);
    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await productService.listProducts(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const listAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await productService.listProductsAdmin(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const uploadProductImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const result = await uploadProductImageToCloudinary(req.file.buffer);
    return res.status(200).json({
      success: true,
      data: { url: result.secure_url, publicId: result.public_id },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Image upload failed';
    next(new ApiError(500, message));
  }
};
