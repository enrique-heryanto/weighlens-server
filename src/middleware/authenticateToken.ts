import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { UnauthorizedError } from '../utils/errors';

/**
 * Middleware to authenticate JWT tokens
 * @param req - The request object
 * @param res - The response object
 * @param next - The next middleware function
 */
const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  passport.authenticate('jwt', { session: false }, (err: any, user: any, info: any) => {
    if (err) {
      return next(err);
    }

    if (!user) {
      return next(new UnauthorizedError('Access token required'));
    }

    if (!user.emailVerified) {
      return next(new UnauthorizedError('Email not verified'));
    }

    req.user = user;
    next();
  })(req, res, next);
};

export default authenticateToken;
