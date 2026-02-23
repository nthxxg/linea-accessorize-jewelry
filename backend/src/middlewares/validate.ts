/**
 * Zod Validation Middleware
 *
 * Validates request data (body, query, params) against a Zod schema.
 * Returns 400 Bad Request with detailed error messages if validation fails.
 *
 * NOTE: This project uses Zod v4 (installed as zod@4.3.6).
 * Zod v4 has a different error format than v3 — we use z.ZodError for catching.
 *
 * Usage in routes (Phase 2+):
 *   import { z } from 'zod';
 *   const createProductSchema = z.object({
 *     body: z.object({ name: z.string().min(1), price: z.number().positive() })
 *   });
 *   router.post('/products', validate(createProductSchema), createProduct);
 *
 * FIX: This file was empty — populated with Zod v4 validation logic
 */
import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';

/**
 * Generic validation middleware factory.
 * @param schema - A Zod object schema with optional body/query/params keys
 */
export const validate = (schema: z.ZodObject<any>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        // Format Zod errors into a readable array of messages
        const errors = error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));

        res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors,
        });
        return;
      }
      next(error);
    }
  };
};
