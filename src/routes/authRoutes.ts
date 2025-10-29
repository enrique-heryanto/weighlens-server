import { Router } from 'express';
import { prisma } from '../config/db';
import { signupSchema } from '../validation/auth/signupSchema';
import { refreshTokenSchema } from '../validation/auth/refreshTokenSchema';
import { logoutSchema } from '../validation/auth/logoutSchema';
import { googleTokenSchema } from '../validation/auth/googleTokenSchema';
import validateRequest from '../middleware/validateRequest';
import authenticateToken from '../middleware/authenticateToken';
import AuthController from '../controllers/authController';
import AuthService from '../services/authService';
import UserService from '../services/userService';
import passport from 'passport';
import { AppError, UnauthorizedError } from '../utils/errors';
import { Request, Response, NextFunction } from 'express';
import { loginSchema } from '../validation/auth/loginSchema';
import { UserSerializer } from '../dtos/userResponseDTO';

const AuthRouter = Router();

const userService = new UserService(prisma);
const authService = new AuthService(prisma, userService);

const authController = new AuthController(authService);

// Route for user signup
AuthRouter.post('/signup', validateRequest(signupSchema), authController.signUp);
AuthRouter.get('/verify-email/:token', authController.verifyEmail);
AuthRouter.post('/login', validateRequest(loginSchema), authController.login);

// Google OAuth routes
// AuthRouter.get('/google', authController.googleAuth);
// AuthRouter.get('/google/callback', authController.googleCallback);
AuthRouter.post('/google/token', validateRequest(googleTokenSchema), authController.googleExchange);

// Token refresh route
AuthRouter.post('/token', validateRequest(refreshTokenSchema), authController.refreshToken);

// Logout route
AuthRouter.post('/logout', validateRequest(logoutSchema), authController.logout);

// Protected route example
AuthRouter.get('/me', authenticateToken, (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'User profile retrieved successfully',
    data: { user: UserSerializer.serialize(req.user) },
  });
});

export default AuthRouter;
