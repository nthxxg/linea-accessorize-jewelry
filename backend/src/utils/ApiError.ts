export class ApiError extends Error {
  statusCode: number;
  
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ApiError';
  }

  static badRequest(msg: string) { return new ApiError(400, msg); }
  static unauthorized(msg = 'Không có quyền truy cập') { return new ApiError(401, msg); }
  static forbidden(msg = 'Truy cập bị từ chối') { return new ApiError(403, msg); }
  static notFound(msg = 'Không tìm thấy') { return new ApiError(404, msg); }
  static conflict(msg: string) { return new ApiError(409, msg); }
}