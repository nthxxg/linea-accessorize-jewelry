import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
// ESM: All relative imports require .js extensions (Node resolves .js → .ts)
import { corsOptions } from './config/cors.js';
import { errorHandler } from './middlewares/errorHandler.js';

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
// Used by Phase 1D to verify the backend is running and CORS is working
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Routes (will be added in Phase 2) ---
// app.use('/api/auth', authRoutes);
// app.use('/api/products', productRoutes);
// app.use('/api/orders', orderRoutes);
// app.use('/api/admin', adminRoutes);

// --- Global Error Handler (must be registered LAST) ---
// Express v5: automatically catches errors thrown in async route handlers
// Express v4 required wrapping async handlers with try/catch or a wrapper
app.use(errorHandler);

export default app;
