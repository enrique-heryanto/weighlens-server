import { Express } from 'express';
import compression from 'compression';
import cors from 'cors';
import { env } from './env';

export const configureSecurity = (app: Express) => {
  // CORS configuration
  const corsOptions = {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) return callback(null, true);

      const allowedOrigins = [env.FRONTEND_URL, 'http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000', 'http://127.0.0.1:3001'];

      // In development, allow localhost with any port
      if (env.NODE_ENV === 'development') {
        const localhostPattern = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;
        if (localhostPattern.test(origin)) {
          return callback(null, true);
        }
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'), false);
      }
    },
    credentials: true, // Allow cookies and authorization headers
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'Cache-Control', 'Pragma'],
    exposedHeaders: ['X-Total-Count'], // Headers that clients can access
    maxAge: 86400, // How long to cache preflight requests (24 hours)
  };

  app.use(cors(corsOptions));

  // Security headers
  app.use((req, res, next) => {
    // Prevent clickjacking
    res.setHeader('X-Frame-Options', 'DENY');

    // Prevent MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Enable XSS protection
    res.setHeader('X-XSS-Protection', '1; mode=block');

    // Referrer policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    next();
  });

  // Compression
  app.use(compression());

  // Trust proxy
  app.set('trust proxy', 1);
};
