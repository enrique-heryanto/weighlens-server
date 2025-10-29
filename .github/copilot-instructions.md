# GitHub Copilot Instructions for Express TypeScript Starter

## 🏗️ **Project Architecture Overview**

This is a **production-ready Express TypeScript authentication starter** with the following architectural patterns:

### **Tech Stack**

- **Express 5.1.0** with automatic async error handling
- **TypeScript** with strict typing and ES2020 target
- **Prisma ORM** with PostgreSQL for database operations
- **Passport.js** for authentication strategies (Local, JWT, Google OAuth)
- **BullMQ + Redis** for background job processing
- **Zod** for request validation and type inference
- **JWT + Refresh Token** authentication system

### **Project Structure**

```
src/
├── config/          # Configuration files (DB, Redis, Passport, Environment)
├── controllers/     # HTTP request handlers
├── services/        # Business logic layer
├── middleware/      # Express middleware (auth, validation, error handling)
├── routes/          # Route definitions
├── utils/           # Utility functions and custom errors
├── validation/      # Zod schemas for request validation
├── types/           # TypeScript type definitions
├── workers/         # Background job processors
└── dtos/           # Data Transfer Objects
```

---

## 🔐 **Authentication System**

### **Current Authentication Flow**

**IMPORTANT**: This project uses **database-stored refresh tokens**, NOT Redis-based ones.

```typescript
// ✅ ACTUAL IMPLEMENTATION (AuthService)
1. Login → Passport Local Strategy validates credentials
2. JWT + RefreshToken generated (stored in PostgreSQL RefreshToken table)
3. Protected routes use Passport JWT Strategy
4. Token refresh rotates both JWT and refresh token (database transaction)

```

### **Key Authentication Components**

#### **AuthService** (`src/services/authService.ts`)

- **Primary authentication logic**
- Handles signup, login, token generation, refresh token rotation
- Uses PostgreSQL for refresh token storage with ACID transactions
- Integrates with email verification queue system

#### **AuthController** (`src/controllers/authController.ts`)

- HTTP layer for authentication endpoints
- Delegates to AuthService for business logic
- Handles OAuth callbacks and error responses

#### **Passport Configuration** (`src/config/passport.ts`)

- **Local Strategy**: Username/email + password authentication
- **JWT Strategy**: Bearer token validation for protected routes
- **Google OAuth Strategy**: Social authentication with account linking

#### **RefreshTokenService** (`src/services/refreshTokenService.ts`)

- **Alternative Redis implementation** - NOT currently used
- Exists for future high-performance scenarios
- Complete but not integrated into current flow

---

## 📊 **Database Schema (Prisma)**

### **Core Models**

```prisma
User {
  id, email, username, password, name, image
  emailVerified, role, createdAt, updatedAt
  // Relations: accounts[], verificationTokens[], refreshTokens[]
}

RefreshToken {
  id, userId, token, expiresAt
  createdAt, lastUsedAt, isRevoked
  // Indexes on userId and token for performance
}

Account {
  // OAuth provider accounts (Google, etc.)
  provider, providerAccountId
}

VerificationToken {
  // Email verification and password reset tokens
  token, type, expiresAt
}
```

### **Migration Strategy**

- Initial migration: User, Account, VerificationToken tables
- Refresh token migration: Added dedicated RefreshToken table with indexes

---

## 🛡️ **Security & Validation**

### **Request Validation** (`src/middleware/validateRequest.ts`)

- Zod schema validation for body, query, params
- Structured error responses with field-level validation
- Type-safe request data transformation

### **Error Handling** (`src/middleware/errorHandler.ts`)

- Custom AppError classes (ValidationError, UnauthorizedError, etc.)
- Development vs production error responses
- Automatic async error catching in Express 5

### **Authentication Middleware** (`src/middleware/authenticateToken.ts`)

- JWT Bearer token validation using Passport
- Typed request.user object integration
- Proper error propagation to error handler

---

## 🔄 **Background Jobs & Email**

### **Queue System** (`src/services/queueService.ts`)

- BullMQ with Redis for job processing
- Email queue for verification emails
- Singleton pattern for queue management

### **Email Worker** (`src/workers/emailWorker.ts`)

- Separate process for email job processing
- Nodemon configuration for worker development
- Redis connection management

---

## ⚙️ **Development Patterns**

### **Service Layer Pattern**

- **Controllers**: HTTP concerns only, delegate to services
- **Services**: Business logic, database operations, external API calls
- **Middleware**: Cross-cutting concerns (auth, validation, logging)

### **Dependency Injection**

```typescript
// Controllers receive services via constructor
const userService = new UserService(prisma);
const authService = new AuthService(prisma, userService);
const authController = new AuthController(authService);
```

### **Error Handling Strategy**

```typescript
// Custom error classes for different scenarios
throw new ValidationError('Message', errorData);
throw new UnauthorizedError('Access denied');
throw new NotFoundError('Resource not found');
```

### **Type Safety**

- Zod schema inference for request validation
- Prisma generated types for database operations
- Express namespace augmentation for request.user typing

---

## 🚀 **Development Workflow**

### **Scripts**

```bash
npm run dev              # Main app with hot reload
npm run dev:worker:email # Email worker with hot reload
npm run build           # TypeScript compilation
npm run lint            # ESLint checking
npm run format          # Prettier formatting
```

### **Environment Configuration**

- Centralized env validation with Zod (`src/config/env.ts`)
- Required vars: DATABASE_URL, JWT_SECRET, Google OAuth, Email SMTP, Redis
- Type-safe environment variable access

---

## 🎯 **When Writing Code**

### **DO:**

- ✅ Use AuthService for all authentication logic (not RefreshTokenService)
- ✅ Validate requests with Zod schemas before processing
- ✅ Throw appropriate custom error classes
- ✅ Use Prisma transactions for multi-table operations
- ✅ Follow the service → controller → route pattern
- ✅ Include proper TypeScript types for all functions
- ✅ Use dependency injection in constructors

### **DON'T:**

- ❌ Put business logic in controllers
- ❌ Skip request validation
- ❌ Use raw SQL queries (use Prisma)
- ❌ Handle async errors manually (Express 5 handles them)
- ❌ Mix authentication strategies (stick to current pattern)

### **Common Patterns:**

```typescript
// Service method pattern
public async methodName(param: Type): Promise<ReturnType> {
  // Validation
  const existing = await this.prisma.model.findUnique(...);
  if (!existing) {
    throw new NotFoundError('Message');
  }

  // Business logic
  const result = await this.prisma.model.create(...);
  return result;
}

// Controller method pattern
public methodName = async (req: Request, res: Response) => {
  const result = await this.service.methodName(req.body);

  res.status(200).json({
    status: 'success',
    message: 'Description',
    data: result,
  });
};
```

---

## 🔧 **Integration Points**

### **Database Operations**

- Always use Prisma client from `src/config/db.ts`
- Use transactions for multi-step operations
- Leverage Prisma's type safety and relationship loading

### **Queue Integration**

- Add jobs via `queueService.addEmailJob(name, data)`
- Handle job processing in worker files
- Graceful degradation if Redis is unavailable

### **OAuth Integration**

- Google strategy handles user creation and account linking
- Existing users can link multiple OAuth providers
- JWT generation unified across all auth methods

---

## 📚 **Key Files Reference**

**Core Authentication:**

- `src/services/authService.ts` - Main auth logic (JWT + refresh tokens)
- `src/controllers/authController.ts` - HTTP handlers
- `src/config/passport.ts` - Passport strategies

**Database & Config:**

- `prisma/schema.prisma` - Database schema
- `src/config/env.ts` - Environment validation
- `src/config/db.ts` - Prisma client setup

**Validation & Security:**

- `src/validation/auth/` - Zod schemas
- `src/middleware/validateRequest.ts` - Request validation
- `src/utils/errors.ts` - Custom error classes

---

This codebase follows modern TypeScript/Express patterns with strong typing, proper error handling, and clean architecture separation. Focus on extending existing patterns rather than introducing new ones.
