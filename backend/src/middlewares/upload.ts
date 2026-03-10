import multer from "multer";
import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiOptions, UploadApiResponse } from 'cloudinary';

export const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadImageFromBuffer = (
    buffer: Buffer,
    options?: UploadApiOptions,
): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream({
            folder: "linea-accessorize-jewelry/avatars",
            resource_type: "image",
            transformation: [{width: 200, height: 200, crop: "fill"}],
            ...options
        }, (error, result) => {
            if (error) {
                reject(error);
            } else {
                resolve(result!);
            }
         });

        uploadStream.end(buffer);
    });
}