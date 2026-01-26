import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import AuthService from '../services/authService';
import { ValidationError } from '../utils/errors';
import { UserSerializer } from '../dtos/userResponseDTO';
// import { env } from '../config/env';

class AuthController {
  constructor(private authService: AuthService) {}

  public signUp = async (req: Request, res: Response) => {
    const dto = await this.authService.signUp(req.body);

    const token = await this.authService.generateJwtToken(dto.id);
    const refreshToken = await this.authService.generateRefreshToken(dto.id);

    res.status(201).json({
      status: 'success',
      message: 'User signed up successfully',
      data: {
        ...UserSerializer.serializeWithToken(dto, token),
        refreshToken,
      },
    });
  };

  public verifyEmail = async (req: Request, res: Response) => {
    const { token } = req.params;

    await this.authService.verifyEmail(token);

    res.status(200).json({
      status: 'success',
      message: 'Email verified successfully',
      data: [],
    });
  };

  public login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      passport.authenticate('local', { session: false }, async (err: any, user: any, info: any) => {
        try {
          if (err) {
            return next(err);
          }

          if (!user) {
            return next(new ValidationError(info.message || 'Authentication failed', {}));
          }

          const token = await this.authService.generateJwtToken(user.id);
          const refreshToken = await this.authService.generateRefreshToken(user.id);

          res.cookie('jwt', token, {
            httpOnly: true,
            // secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
          });

          res.cookie('refreshJwt', refreshToken, {
            httpOnly: true,
            // secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
          });

          res.status(200).json({
            status: 'success',
            message: 'User logged in successfully',
            data: {
              ...UserSerializer.serialize(user),
            },
          });
        } catch (error) {
          next(error);
        }
      })(req, res, next);
    } catch (error) {
      next(error);
    }
  };

  public googleExchange = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code, redirect_uri } = req.body;
      const user = await this.authService.googleExchange(code, redirect_uri);

      // Generate JWT and refresh tokens
      const token = await this.authService.generateJwtToken(user.id);
      const refreshToken = await this.authService.generateRefreshToken(user.id);

      res.status(200).json({
        status: 'success',
        message: 'Google authentication successful',
        data: {
          ...UserSerializer.serializeWithToken(user, token),
          refreshToken,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  public refreshToken = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new ValidationError('Refresh token is required', {});
    }

    const tokens = await this.authService.refreshJwtToken(refreshToken);

    res.status(200).json({
      status: 'success',
      message: 'Token refreshed successfully',
      data: tokens,
    });
  };

  public logout = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await this.authService.revokeRefreshToken(refreshToken);
    }

    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully',
      data: [],
    });
  };
}

export default AuthController;
