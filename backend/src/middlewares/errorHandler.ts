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

function getPrismaErrorMessage(err: Prisma.PrismaClientKnownRequestError) {
  switch (err.code) {
    case 'P2002': {
      const target = (err.meta?.target as string[])?.join(', ') ?? 'field';
      return { status: 409, message: `A record with this ${target} already exists` };
    }
    case 'P2003':
      return { status: 400, message: 'Referenced record does not exist' };
    case 'P2025':
      return { status: 404, message: 'Record not found' };
    default:
      return { status: 500, message: 'Database error' };
  }
}

function getMulterErrorMessage(err: multer.MulterError) {
  switch (err.code) {
    case 'LIMIT_FILE_SIZE': return 'File too large (max 10MB)';
    case 'LIMIT_FILE_COUNT': return 'Too many files (max 8)';
    case 'LIMIT_UNEXPECTED_FILE': return 'Unexpected file field';
    default: return `Upload error: ${err.message}`;
  }
}
