import multer from "multer";
import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiOptions, UploadApiResponse } from 'cloudinary';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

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
    limits: { fileSize: 5 * 1024 * 1024, files: 5 },
    fileFilter: (_req, file, cb) => {
        cb(null, ALLOWED_MIME_TYPES.includes(file.mimetype));
    },
});

export const uploadReturnEvidence = (buffer: Buffer): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream({
            folder: "linea-accessorize-jewelry/returns",
            resource_type: "image",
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
