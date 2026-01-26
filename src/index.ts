import 'dotenv/config';
import express, { Express, Request, Response, NextFunction } from 'express';
import passport from 'passport';
import errorHandler from './middleware/errorHandler';
import { Router } from 'express';
import { env } from './config/env';
import { NotFoundError } from './utils/errors';
import AuthRouter from './routes/authRoutes';
import UserRouter from './routes/userRoutes';
import { configureSecurity } from './config/security';
import cookieParser from 'cookie-parser';

const app: Express = express();
const PORT = env.PORT;

const router: Router = Router();

app.use(express.json());
app.use(cookieParser());

configureSecurity(app);

// Passport configuration
app.use(passport.initialize());

import './config/passport';

// hello world route
router.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.use('/', router);

app.use('/test/error', (req: Request, res: Response) => {
  // This route is for testing error handling
  throw new NotFoundError('This is a test error', { additional: 'data' });
});

app.use('/test/async', async (req: Request, res: Response) => {
  // This route is for testing async error handling
  await new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error('This is an async test error'));
    }, 500);
  });
});

app.use('/auth', AuthRouter);
app.use('/users', UserRouter);

// Catch all route for undefined endpoints
app.use((req: Request, res: Response) => {
  throw new NotFoundError('Endpoint not found', {
    method: req.method,
  });
});

// Error handling middleware
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

export { app };
