import { Request, Response, NextFunction } from 'express';
import * as productService from '../services/productService.js';
import { paginatedResponse } from '../utils/pagination.js';
import { uploadProductImage as uploadProductImageToCloudinary, deleteCloudinaryImage } from '../middlewares/upload.js';
import { ApiError } from '../utils/ApiError.js';
import { createProductMultipartSchema, updateProductMultipartSchema, bulkStatusSchema } from '../validations/productValidation.js';

interface ImageInput {
  url: string;
  publicId?: string;
  altText?: string;
  isPrimary?: boolean;
  displayOrder?: number;
  materialId?: string | null;
}

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Validate multipart body
    const parsed = createProductMultipartSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.errors.map((e) => e.message).join(', ');
      throw ApiError.badRequest(message);
    }

    const { existingImages: existingImagesJson, materials: materialsJson, sizes: sizesJson, ...productData } = parsed.data;

    // 2. Parse existing images (for duplicates that retain prior images)
    let existingImages: ImageInput[] = [];
    if (existingImagesJson) {
      try { existingImages = JSON.parse(existingImagesJson); } catch { /* ignore */ }
    }

    // 2b. Parse inline materials/sizes
    let materials: { value: string; label: string; colorHex?: string | null; displayOrder?: number }[] | undefined;
    let sizes: { value: string; unit?: string; displayOrder?: number }[] | undefined;
    if (materialsJson) {
      try { materials = JSON.parse(materialsJson); } catch { /* ignore */ }
    }
    if (sizesJson) {
      try { sizes = JSON.parse(sizesJson); } catch { /* ignore */ }
    }

    // 3. Upload new files to Cloudinary
    const files = (req.files as Express.Multer.File[]) ?? [];
    const uploadedImages: { url: string; publicId: string }[] = [];

    if (files.length > 0) {
      const results = await Promise.allSettled(
        files.map((f) => uploadProductImageToCloudinary(f.buffer)),
      );

      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length > 0) {
        // Clean up successful uploads
        const successful = results.filter((r) => r.status === 'fulfilled') as PromiseFulfilledResult<any>[];
        await Promise.allSettled(
          successful.map((r) => deleteCloudinaryImage(r.value.public_id).catch(() => {})),
        );
        throw new ApiError(500, 'Failed to upload one or more images');
      }

      for (const r of results) {
        if (r.status === 'fulfilled') {
          uploadedImages.push({ url: r.value.secure_url, publicId: r.value.public_id });
        }
      }
    }

    // 4. Merge images: existing first, then new uploads
    const images: ImageInput[] = [
      ...existingImages,
      ...uploadedImages.map((img, i) => ({
        url: img.url,
        publicId: img.publicId,
        isPrimary: existingImages.length === 0 && i === 0,
        displayOrder: existingImages.length + i,
      })),
    ];

    // 5. Create product
    try {
      const product = await productService.createProduct({
        ...productData,
        images: images.length > 0 ? images : undefined,
        materials,
        sizes,
      });
      res.status(201).json({ success: true, data: product });
    } catch (dbError) {
      // Clean up newly uploaded Cloudinary images on DB failure
      if (uploadedImages.length > 0) {
        await Promise.allSettled(
          uploadedImages.map((img) => deleteCloudinaryImage(img.publicId).catch(() => {})),
        );
      }
      throw dbError;
    }
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Validate multipart body
    const parsed = updateProductMultipartSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.errors.map((e) => e.message).join(', ');
      throw ApiError.badRequest(message);
    }

    const { existingImages: existingImagesJson, ...productData } = parsed.data;

    // 2. Parse existing images
    let existingImages: ImageInput[] | undefined;
    if (existingImagesJson) {
      try { existingImages = JSON.parse(existingImagesJson); } catch { /* ignore */ }
    }

    // 3. Upload new files to Cloudinary
    const files = (req.files as Express.Multer.File[]) ?? [];
    const uploadedImages: { url: string; publicId: string }[] = [];

    if (files.length > 0) {
      const results = await Promise.allSettled(
        files.map((f) => uploadProductImageToCloudinary(f.buffer)),
      );

      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length > 0) {
        const successful = results.filter((r) => r.status === 'fulfilled') as PromiseFulfilledResult<any>[];
        await Promise.allSettled(
          successful.map((r) => deleteCloudinaryImage(r.value.public_id).catch(() => {})),
        );
        throw new ApiError(500, 'Failed to upload one or more images');
      }

      for (const r of results) {
        if (r.status === 'fulfilled') {
          uploadedImages.push({ url: r.value.secure_url, publicId: r.value.public_id });
        }
      }
    }

    // 4. Merge images if any image data was provided.
    // If `kept` has no primary (caller replaced/cleared the main image), the first
    // newly uploaded file becomes the new primary. Frontend convention: mainFile is
    // always pushed first into the upload list, so index 0 = the new main image.
    let images: ImageInput[] | undefined;
    if (existingImages !== undefined || uploadedImages.length > 0) {
      const kept = existingImages ?? [];
      const hasExistingPrimary = kept.some((img) => img.isPrimary === true);
      images = [
        ...kept,
        ...uploadedImages.map((img, i) => ({
          url: img.url,
          publicId: img.publicId,
          isPrimary: !hasExistingPrimary && i === 0,
          displayOrder: kept.length + i,
        })),
      ];
    }

    // 5. Update product
    try {
      const userRole = (req as any).user?.role;
      const product = await productService.updateProduct(req.params.id, {
        ...productData,
        ...(images !== undefined && { images }),
      }, userRole);
      res.json({ success: true, data: product });
    } catch (dbError) {
      if (uploadedImages.length > 0) {
        await Promise.allSettled(
          uploadedImages.map((img) => deleteCloudinaryImage(img.publicId).catch(() => {})),
        );
      }
      throw dbError;
    }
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

// Public lookup by id (active products only). Used by reorder + cart self-heal.
export const getPublicById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.getActiveProductById(req.params.id);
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

export const bulkUpdateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = bulkStatusSchema.safeParse({ body: req.body });
    if (!parsed.success) {
      const message = parsed.error.errors.map((e) => e.message).join(', ');
      throw ApiError.badRequest(message);
    }
    const { productIds, status } = parsed.data.body;
    const userRole = (req as any).user?.role;
    const result = await productService.bulkUpdateStatus(productIds, status, userRole);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const deleteProductImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { publicId } = req.body;
    if (!publicId) {
      return res.status(400).json({ success: false, message: 'publicId is required' });
    }

    // Verify image exists in database before deleting
    const image = await import('../config/database.js').then(m =>
      m.default.productImage.findFirst({ where: { publicId } }),
    );
    if (!image) {
      throw ApiError.notFound('Không tìm thấy hình ảnh');
    }

    await deleteCloudinaryImage(publicId);
    return res.json({ success: true, message: 'Image deleted' });
  } catch (error) {
    next(error);
  }
};

export const autocomplete = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = (req.query.q as string) || '';
    const limit = Math.min(Number(req.query.limit) || 5, 10);
    const data = await productService.autocomplete(q, limit);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
