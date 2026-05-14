import multer from "multer";
import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiOptions, UploadApiResponse } from 'cloudinary';
import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
const ALLOWED_EVIDENCE_MIME_TYPES = [...ALLOWED_MIME_TYPES, ...ALLOWED_VIDEO_MIME_TYPES];

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
const EVIDENCE_MAX_FILES = 5;
const EVIDENCE_MAX_VIDEOS = 1;

export const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        cb(null, ALLOWED_MIME_TYPES.includes(file.mimetype));
    },
});

export const uploadProductMulter = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        cb(null, ALLOWED_MIME_TYPES.includes(file.mimetype));
    },
});

export const uploadProductImagesMulter = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 8 },
    fileFilter: (_req, file, cb) => {
        cb(null, ALLOWED_MIME_TYPES.includes(file.mimetype));
    },
});

export const uploadAvatar = (buffer: Buffer): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream({
            folder: "linea-accessorize-jewelry/avatars",
            resource_type: "image",
            type: "upload",
            transformation: [{ width: 200, height: 200, crop: "fill" }],
        }, (error, result) => {
            if (error) reject(error);
            else resolve(result!);
        });
        uploadStream.end(buffer);
    });
};

export const uploadProductImage = (
    buffer: Buffer,
    options?: UploadApiOptions,
): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream({
            folder: "linea-accessorize-jewelry/products",
            resource_type: "image",
            type: "upload",
            ...options,
        }, (error, result) => {
            if (error) reject(error);
            else resolve(result!);
        });
        uploadStream.end(buffer);
    });
};

export const uploadReturnEvidenceMulter = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: VIDEO_MAX_BYTES, files: EVIDENCE_MAX_FILES },
    fileFilter: (_req, file, cb) => {
        cb(null, ALLOWED_EVIDENCE_MIME_TYPES.includes(file.mimetype));
    },
});

/**
 * Post-multer validator for return evidence uploads.
 * Multer's fileFilter can't see the full array, so the "max 1 video in 5 files"
 * rule and per-type size limits are enforced here.
 */
export const validateReturnEvidenceFiles = (req: Request, _res: Response, next: NextFunction) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) {
        return next(new ApiError(400, 'Vui lòng đính kèm ít nhất một ảnh hoặc video bằng chứng.'));
    }
    if (files.length > EVIDENCE_MAX_FILES) {
        return next(new ApiError(400, `Chỉ được đính kèm tối đa ${EVIDENCE_MAX_FILES} tệp.`));
    }

    let videoCount = 0;
    for (const file of files) {
        const isVideo = file.mimetype.startsWith('video/');
        if (isVideo) {
            videoCount += 1;
            if (videoCount > EVIDENCE_MAX_VIDEOS) {
                return next(new ApiError(400, `Chỉ được đính kèm tối đa ${EVIDENCE_MAX_VIDEOS} video.`));
            }
            if (file.size > VIDEO_MAX_BYTES) {
                return next(new ApiError(400, `Video "${file.originalname}" vượt quá 50MB.`));
            }
        } else {
            if (file.size > IMAGE_MAX_BYTES) {
                return next(new ApiError(400, `Ảnh "${file.originalname}" vượt quá 5MB.`));
            }
        }
    }
    next();
};

export const uploadReturnEvidence = (
    buffer: Buffer,
    mimetype: string,
    folder = "linea-accessorize-jewelry/returns",
): Promise<UploadApiResponse> => {
    const isVideo = mimetype.startsWith('video/');
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream({
            folder,
            resource_type: isVideo ? "video" : "image",
            type: "upload",
        }, (error, result) => {
            if (error) reject(error);
            else resolve(result!);
        });
        uploadStream.end(buffer);
    });
};

export const deleteCloudinaryImage = async (publicId: string): Promise<void> => {
    await cloudinary.uploader.destroy(publicId);
};
