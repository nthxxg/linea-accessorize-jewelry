export interface ApiErrorOptions {
  code?: string;
  meta?: Record<string, unknown>;
}

export class ApiError extends Error {
  statusCode: number;
  code?: string;
  meta?: Record<string, unknown>;

  constructor(statusCode: number, message: string, opts?: ApiErrorOptions) {
    super(message);
    this.statusCode = statusCode;
    this.code = opts?.code;
    this.meta = opts?.meta;
    this.name = 'ApiError';
  }

  static badRequest(msg: string, opts?: ApiErrorOptions) { return new ApiError(400, msg, opts); }
  static unauthorized(msg = 'Không có quyền truy cập', opts?: ApiErrorOptions) { return new ApiError(401, msg, opts); }
  static forbidden(msg = 'Truy cập bị từ chối', opts?: ApiErrorOptions) { return new ApiError(403, msg, opts); }
  static notFound(msg = 'Không tìm thấy') { return new ApiError(404, msg); }
  static conflict(msg: string) { return new ApiError(409, msg); }
}
