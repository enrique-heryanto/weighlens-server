import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { Strategy as LocalStrategy } from 'passport-local';
import { prisma } from './db';
import { env } from './env';
import bcrypt from 'bcryptjs';

//
// GOOGLE OAUTH STRATEGY
//
// passport.use(
//   new GoogleStrategy(
//     {
//       clientID: env.GOOGLE_CLIENT_ID,
//       clientSecret: env.GOOGLE_CLIENT_SECRET,
//       callbackURL: env.GOOGLE_API_CALLBACK_URL,
//     },
//     async (accessToken, refreshToken, profile, done) => {
//       try {
//         // This function is called after the user authenticates with Google.
//         // `profile` contains their Google profile information.

//         // 1. Find if an account for this Google user already exists
//         const existingAccount = await prisma.account.findUnique({
//           where: {
//             provider_providerAccountId: {
//               provider: 'google',
//               providerAccountId: profile.id,
//             },
//           },
//           include: { user: true },
//         });

//         if (existingAccount) {
//           // User already exists, log them in.
//           return done(null, existingAccount.user);
//         }

//         // 2. If no account exists, check if a user with this email already exists
//         const existingUser = await prisma.user.findUnique({
//           where: { email: profile.emails?.[0].value },
//         });

//         if (existingUser) {
//           // A user with this email exists, but hasn't linked their Google account yet.
//           // Link the new Google account to the existing user.
//           await prisma.account.create({
//             data: {
//               provider: 'google',
//               providerAccountId: profile.id,
//               userId: existingUser.id,
//             },
//           });
//           return done(null, existingUser);
//         }

//         // 3. If no user or account exists, this is a brand new user.
//         // Create a new User and a new Account in a single transaction.
//         const newUser = await prisma.user.create({
//           data: {
//             email: profile.emails![0].value,
//             name: profile.displayName,
//             image: profile.photos?.[0].value,
//             username: profile.emails![0].value.split('@')[0] + Math.random().toString(36).substring(2, 7),
//             emailVerified: new Date(),
//             accounts: {
//               create: [
//                 {
//                   provider: 'google',
//                   providerAccountId: profile.id,
//                 },
//               ],
//             },
//           },
//           include: { accounts: true },
//         });

//         return done(null, newUser);
//       } catch (error) {
//         return done(error as Error);
//       }
//     }
//   )
// );

//
// LOCAL STRATEGY login using email/username and password
//
passport.use(
  new LocalStrategy(
    {
      usernameField: 'login',
      passwordField: 'password',
    },
    async (login, password, done) => {
      try {
        const user = await prisma.user.findFirst({
          where: {
            OR: [{ email: login }, { username: login }],
          },
        });

        if (!user) {
          return done(null, false, { message: 'Invalid email/username or password' });
        }

        // User haven't created password and only used OAuth
        if (user.password == null) {
          return done(null, false, { message: 'Please login with OAuth' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return done(null, false, { message: 'Invalid email or password' });
        }

        return done(null, user);
      } catch (error) {
        return done(error as Error);
      }
    }
  )
);


const cookieExtractor = (req: any) => {
  let token = null;
  if (req && req.cookies) {
    token = req.cookies['jwt'];
  }
  return token;
};

//
// JWT STRATEGY
// Used for authenticating API requests with JWT tokens.
//
passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromExtractors([
        cookieExtractor,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      secretOrKey: env.JWT_SECRET,
    },
    async (payload, done) => {
      try {
        const user = await prisma.user.findUnique({
          where: { id: payload.userId },
        });
        if (user) {
          return done(null, user); // User found, authentication successful.
        } else {
          return done(null, false); // No user found.
        }
      } catch (error) {
        return done(error, false);
      }
    }
  )
);
