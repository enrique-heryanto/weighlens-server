import { PrismaClient, Prisma, $Enums } from '@prisma/client';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { google } from 'googleapis';
import { env } from '../config/env';
import { SignupSchemaType } from '../validation/auth/signupSchema';
import { ValidationError, UnauthorizedError } from '../utils/errors';
import SignUpDResponseDTO from '../dtos/signUpResponseDTO';
import UserService from './userService';
import queueService from './queueService';

class AuthService {
  private googleClient: OAuth2Client;

  constructor(
    private prisma: PrismaClient,
    private userService: UserService
  ) {
    this.googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
  }

  /**
   * Sign up a new user
   * @param userData - User data from the signup request
   * @returns The created user data
   */
  public async signUp(userData: SignupSchemaType['body']) {
    const { name, username, email, password } = userData;

    const existingUserByUsername = await this.userService.findByUsername(username);

    if (existingUserByUsername) {
      throw new ValidationError('Username already exists', {
        body: { username: { message: 'Username is already taken', code: 'unique' } },
      });
    }

    const existingUserByEmail = await this.userService.findByEmail(email);

    if (existingUserByEmail) {
      throw new ValidationError('Email already exists', {
        body: { email: { message: 'Email is already taken', code: 'unique' } },
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // create user and their verification token
    const { user, verificationToken } = await this.prisma.$transaction(async (tx) => {
      const user = await this.userService.create(
        {
          name,
          username,
          email,
          password: hashedPassword,
        },
        tx
      );

      const verificationToken = await this.createVerificationToken(user.id, tx);

      return { user, verificationToken };
    });

    // on fail, don't fail the signup.
    try {
      await queueService.addEmailJob('sendVerificationEmail', {
        to: user.email,
        token: verificationToken.token,
      });
    } catch (error) {
      console.error('Error adding email job to queue:', error);
    }

    return new SignUpDResponseDTO(user.id, user.name || '', user.username || '', user.email || '', user.image);
  }

  /**
   * Creates a verification token for a user
   * @param userId - The ID of the user
   * @param tx - The Prisma transaction client
   * @returns The created verification token
   */
  private async createVerificationToken(userId: string, tx: Prisma.TransactionClient) {
    const client = tx || this.prisma;

    const verificationToken = await client.verificationToken.create({
      data: {
        userId,
        token: crypto.randomBytes(32).toString('hex'),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });

    return verificationToken;
  }

  /**
   * Verifies the email address of a user
   * @param token - The verification token
   */
  public async verifyEmail(token: string) {
    const verificationToken = await this.prisma.verificationToken.findUnique({
      where: { token, type: $Enums.TokenType.EMAIL_VERIFICATION },
      include: { user: true },
    });

    if (!verificationToken || verificationToken.expiresAt < new Date()) {
      throw new ValidationError('Invalid or expired verification token');
    }

    await this.prisma.user.update({
      where: { id: verificationToken.userId },
      data: { emailVerified: new Date() },
    });

    await this.prisma.verificationToken.delete({
      where: { id: verificationToken.id },
    });

    return;
  }

  /**
   * Generates a JWT token for a user
   * @param userId - The ID of the user
   * @returns The generated JWT token
   */
  public async generateJwtToken(userId: string) {
    return jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: (env.JWT_EXPIRES_IN || undefined) as jwt.SignOptions['expiresIn'] });
  }

  /**
   * Generates a refresh token for a user
   * @param userId - The ID of the user
   * @returns The generated refresh token
   */
  public async generateRefreshToken(userId: string) {
    const refreshToken = crypto.randomBytes(32).toString('hex');

    // Store refresh token in dedicated RefreshToken table
    await this.prisma.refreshToken.create({
      data: {
        userId,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    return refreshToken;
  }

  /**
   * Refreshes the JWT token using the provided refresh token
   * @param refreshToken - The refresh token
   * @returns The new access token and refresh token
   */
  public async refreshJwtToken(refreshToken: string) {
    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: {
        token: refreshToken,
      },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.expiresAt < new Date() || tokenRecord.isRevoked) {
      throw new ValidationError('Invalid or expired refresh token', {});
    }

    // Update last used timestamp
    await this.prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { lastUsedAt: new Date() },
    });

    // Generate new JWT
    const newJwtToken = await this.generateJwtToken(tokenRecord.userId);

    // Optionally rotate refresh token for better security
    await this.prisma.refreshToken.delete({
      where: { id: tokenRecord.id },
    });

    const newRefreshToken = await this.generateRefreshToken(tokenRecord.userId);

    return {
      token: newJwtToken,
      refreshToken: newRefreshToken,
      user: {
        id: tokenRecord.user.id,
        name: tokenRecord.user.name,
        username: tokenRecord.user.username,
        email: tokenRecord.user.email,
      },
    };
  }

  /**
   * Revokes a refresh token
   * @param refreshToken - The refresh token
   */
  public async revokeRefreshToken(refreshToken: string) {
    await this.prisma.refreshToken.update({
      where: { token: refreshToken },
      data: { isRevoked: true },
    });
  }

  /**
   * Revokes all refresh tokens for a user
   * @param userId - The ID of the user
   */
  public async revokeAllUserTokens(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId },
      data: { isRevoked: true },
    });
  }

  /**
   * Cleans up expired refresh tokens
   */
  public async cleanupExpiredTokens() {
    await this.prisma.refreshToken.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: new Date() } }, { isRevoked: true }],
      },
    });
  }

  /**
   * Exchanges google auth code for user info. Make sure code passed have 'email' and 'profile' scope.
   * @param code - The authorization code received from Google
   * @param redirectUri - The redirect URI that was used to generate the authorization code
   * @returns user
   */
  public async googleExchange(code: string, redirectUri: string) {
    try {
      // Create OAuth client with the specific redirect URI used by the client
      const dynamicGoogleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, redirectUri);

      // Exchange the authorization code for tokens
      const { tokens } = await dynamicGoogleClient.getToken(code);

      if (!tokens.access_token) {
        throw new UnauthorizedError('Failed to obtain access token from Google');
      }

      // Set credentials to get user info
      dynamicGoogleClient.setCredentials(tokens);

      // Get user profile information
      const oauth2 = google.oauth2({
        version: 'v2',
        auth: dynamicGoogleClient,
      });

      const { data: profile } = await oauth2.userinfo.get();

      if (!profile.email) {
        throw new UnauthorizedError('Email not provided by Google');
      }

      // Find or create user using the same logic as passport strategy
      const user = await this.createOrFindUserGoogle(profile);

      return user;
    } catch (error: any) {
      // Handle Google API errors specifically
      if (error?.response?.data?.error) {
        const googleError = error.response.data.error;
        const googleErrorDescription = error.response.data.error_description || '';

        switch (googleError) {
          case 'invalid_grant':
            throw new UnauthorizedError('Authorization code has expired or is invalid. Please try again.');
          case 'invalid_request':
            throw new ValidationError('Invalid request parameters', {});
          case 'unauthorized_client':
            throw new UnauthorizedError('Unauthorized client or invalid credentials');
          case 'invalid_client':
            throw new UnauthorizedError('Invalid client configuration');
          default:
            throw new UnauthorizedError(`Google authentication failed: ${googleErrorDescription || googleError}`);
        }
      }

      // Handle other Google Auth Library errors
      if (error?.code === 400) {
        throw new UnauthorizedError('Invalid authorization code or redirect URI mismatch');
      }
      if (error?.code === 401) {
        throw new UnauthorizedError('Google authentication failed - invalid credentials');
      }

      // Re-throw known error types
      if (error instanceof UnauthorizedError || error instanceof ValidationError) {
        throw error;
      }

      // For unexpected/system errors, throw regular Error (500 status)
      throw new Error(`Google authentication system error: ${error?.message || 'Unknown error'}`);
    }
  }

  /**
   * Creates or finds a user based on Google profile information
   * @param profile - Google user profile data
   * @returns user
   */
  public async createOrFindUserGoogle(profile: any) {
    // 1. Find if an account for this Google user already exists
    const existingAccount = await this.prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: 'google',
          providerAccountId: profile.id,
        },
      },
      include: { user: true },
    });

    if (existingAccount) {
      // User already exists, return them
      return existingAccount.user;
    }

    // 2. If no account exists, check if a user with this email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: profile.email },
    });

    if (existingUser) {
      // A user with this email exists, but hasn't linked their Google account yet.
      // Link the new Google account to the existing user.
      await this.prisma.account.create({
        data: {
          provider: 'google',
          providerAccountId: profile.id,
          userId: existingUser.id,
        },
      });
      return existingUser;
    }

    // 3. If no user or account exists, this is a brand new user.
    // Create a new User and a new Account in a single transaction.
    const newUser = await this.prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        image: profile.picture,
        username: profile.email.split('@')[0] + Math.random().toString(36).substring(2, 7),
        emailVerified: new Date(), // Google accounts are pre-verified
        accounts: {
          create: [
            {
              provider: 'google',
              providerAccountId: profile.id,
            },
          ],
        },
      },
      include: { accounts: true },
    });

    return newUser;
  }
}

export default AuthService;
