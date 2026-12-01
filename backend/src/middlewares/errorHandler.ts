import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // 1. Known API errors (already structured)
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.code && { code: err.code }),
      ...(err.meta && { meta: err.meta }),
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  // 2. Prisma known request errors (constraint violations, FK errors, etc.)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const prismaMessage = getPrismaErrorMessage(err);
    return res.status(prismaMessage.status).json({
      success: false,
      message: prismaMessage.message,
      ...(process.env.NODE_ENV === 'development' && { code: err.code, meta: err.meta }),
    });
  }

  // 3. Prisma validation errors (wrong field type, missing required field, etc.)
  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      success: false,
      message: 'Invalid data sent to database',
      ...(process.env.NODE_ENV === 'development' && { details: err.message }),
    });
  }

  // 4. Multer errors (file too large, too many files, etc.)
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: getMulterErrorMessage(err),
    });
  }

  // 5. Body-parser SyntaxError (malformed JSON)
  if (err.name === 'SyntaxError' && 'status' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed request body',
    });
  }

  // 6. Fallback: unknown error
  console.error('Unhandled error:', err);
  return res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'development'
      ? err.message || 'Internal server error'
      : 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

function getPrismaErrorMessage(err: Prisma.PrismaClientKnownRequestError): { status: number; message: string } {
  switch (err.code) {
    case 'P2002': {
      const target = (err.meta?.target as string[])?.join(', ') ?? 'trường';
      return { status: 409, message: `Dữ liệu với ${target} này đã tồn tại` };
    }
    case 'P2003':
      return { status: 400, message: 'Bản ghi tham chiếu không tồn tại' };
    case 'P2025':
      return { status: 404, message: 'Không tìm thấy bản ghi' };
    case 'P2034':
      // Transaction conflict — commonly occurs with the PgBouncer pooler when pgbouncer=true is missing
      console.error('[Prisma P2034] Transaction conflict:', { meta: err.meta, message: err.message });
      return { status: 409, message: 'Yêu cầu bị xung đột, vui lòng thử lại' };
    case 'P2024':
      // Connection pool timeout — commonly occurs when Neon cold starts or when there are too many connections
      console.error('[Prisma P2024] Connection pool timeout:', { meta: err.meta });
      return { status: 503, message: 'Máy chủ đang bận, vui lòng thử lại sau' };
    case 'P2021':
      console.error('[Prisma P2021] Table not found:', { meta: err.meta });
      return { status: 500, message: 'Lỗi cấu hình cơ sở dữ liệu' };
    case 'P2022':
      console.error('[Prisma P2022] Column not found:', { meta: err.meta });
      return { status: 500, message: 'Lỗi cấu hình cơ sở dữ liệu' };
    default:
      console.error(`[Prisma] Unhandled error code: ${err.code}`, {
        code: err.code,
        meta: err.meta,
        message: err.message,
      });
      return { status: 500, message: 'Lỗi cơ sở dữ liệu' };
  }
}

function getMulterErrorMessage(err: multer.MulterError) {
  switch (err.code) {
    case "LIMIT_FILE_SIZE": return "Tệp quá lớn (tối đa 10MB)";
    case "LIMIT_FILE_COUNT": return "Quá nhiều tệp (tối đa 8)";
    case "LIMIT_UNEXPECTED_FILE": return "Trường tệp không mong muốn";
    default: return `Lỗi tải lên  : ${err.message}`;
  }
}
