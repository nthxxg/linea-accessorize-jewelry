import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
// ESM: All relative imports require .js extensions (Node resolves .js → .ts)
import { corsOptions } from './config/cors.js';
import { errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/authRoute.js';
import categoryRoutes from './routes/categoryRoute.js';

import productRoutes from './routes/productRoute.js';
import userRoutes from './routes/userRoute.js';
import cartRoutes from './routes/cartRoute.js';
import wishlistRoutes from './routes/wishlistRoute.js';
import orderRoutes from './routes/orderRoute.js';
import reviewRoutes from './routes/reviewRoute.js';
import paymentRoutes from './routes/paymentRoute.js';
import notificationRoutes from './routes/notificationRoute.js';
import voucherRoutes from './routes/voucherRoute.js';
import reportRoutes from './routes/reportRoute.js';
import inventoryRoutes from './routes/inventoryRoute.js';
import bannerRoutes from './routes/bannerRoute.js';
import systemSettingRoutes from './routes/systemSettingRoute.js';
import supplierRoutes from './routes/supplierRoute.js';
import auditLogRoutes from './routes/auditLogRoute.js';
import vnpayLogRoutes from './routes/vnpayLogRoute.js';
import emailTemplateRoutes from './routes/emailTemplateRoute.js';
import returnRoutes from './routes/returnRoute.js';
import grnRoutes from './routes/grnRoute.js';
import blogRoutes from './routes/blogRoute.js';
import materialRoutes from './routes/materialRoute.js';
import sizeRoutes from './routes/sizeRoute.js';
import { auditLogger } from './middlewares/auditLogger.js';
import { hideCostPrice } from './middlewares/hideCostPrice.js';
import { v2 as cloudinary } from 'cloudinary';
import swaggerUi from 'swagger-ui-express';
import { buildOpenApiDocument } from './docs/openapi.js';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const app = express();

// --- Global Middleware ---
// helmet: Sets various HTTP security headers (XSS protection, content-type sniffing, etc.)
app.use(helmet());

// cors: Enables Cross-Origin Resource Sharing so the frontend (localhost:8080) can call this API
app.use(cors(corsOptions));

// morgan: HTTP request logger for development debugging
app.use(morgan('dev'));

// express.json: Parses incoming JSON request bodies (req.body)
app.use(express.json());

// express.urlencoded: Parses URL-encoded form data
app.use(express.urlencoded({ extended: true }));

// cookieParser: Parses cookies from request headers (used for refresh tokens)
app.use(cookieParser());

// --- Health Check Endpoint ---

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- OpenAPI Documentation ---
// Download the JSON spec to import into Postman/Insomnia or for testing
const openApiDoc = buildOpenApiDocument();
app.get('/api/openapi.json', (_req, res) => {
  res.json(openApiDoc);
});
// Swagger UI at /api-docs — open in your browser to test endpoints directly
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiDoc, {
    customSiteTitle: 'Linea Jewelry API Docs',
    swaggerOptions: { persistAuthorization: true, tryItOutEnabled: true, docExpansion: 'none' },
  }),
);

// --- Audit Logger (logs POST/PUT/PATCH/DELETE on all API routes) ---
app.use(auditLogger);

// --- Hide costPrice from everyone except ADMIN/STAFF (LQ-103) ---
app.use(hideCostPrice);

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);

app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/vouchers', voucherRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/settings', systemSettingRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/vnpay-logs', vnpayLogRoutes);
app.use('/api/email-templates', emailTemplateRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/grn', grnRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/sizes', sizeRoutes);

// --- Global Error Handler (must be registered LAST) ---
// Express v5: automatically catches errors thrown in async route handlers
// Express v4 required wrapping async handlers with try/catch or a wrapper
app.use(errorHandler);

export default app;
