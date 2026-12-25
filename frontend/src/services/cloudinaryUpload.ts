/**
 * Direct upload to Cloudinary using a signed payload obtained from our backend.
 *
 * Why XHR instead of apiClient (axios):
 *   - apiClient has a JWT response interceptor; Cloudinary 401 (bad signature)
 *     must NOT trigger our refresh-token flow.
 *   - XMLHttpRequest exposes `upload.onprogress` natively, which we need for
 *     the progress bar in the return-request dialog.
 *
 * Why direct upload at all: relaying a large video through our backend took
 * longer than the 15s timeout of apiClient, so the request was cancelled.
 */

export interface CloudinarySignedParams {
  signature: string;
  timestamp: number;
  folder: string;
  cloud_name: string;
  api_key: string;
}

export async function uploadToCloudinary(
  file: File,
  params: CloudinarySignedParams,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const resourceType = file.type.startsWith('video/') ? 'video' : 'image';
  const url = `https://api.cloudinary.com/v1_1/${params.cloud_name}/${resourceType}/upload`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', params.api_key);
  formData.append('timestamp', String(params.timestamp));
  formData.append('signature', params.signature);
  formData.append('folder', params.folder);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.timeout = 180_000; // 3 min — enough for a 50MB clip on Slow 3G
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const res = JSON.parse(xhr.responseText);
          if (res.secure_url) resolve(res.secure_url);
          else reject(new Error('Cloudinary response missing secure_url'));
        } catch {
          reject(new Error('Cloudinary response parse error'));
        }
      } else {
        reject(new Error(`Cloudinary upload failed (${xhr.status}): ${xhr.responseText.slice(0, 200)}`));
      }
    };
    xhr.onerror = () => reject(new Error('Cloudinary upload network error'));
    xhr.ontimeout = () => reject(new Error('Cloudinary upload timeout'));
    xhr.send(formData);
  });
}
