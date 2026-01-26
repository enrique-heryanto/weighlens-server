// This file uses declaration merging to add a custom property to the Express Request type.
import { User as PrismaUser } from '@prisma/client';
import http from 'http';

declare global {
  namespace Express {
    interface User extends PrismaUser {}
  }
}

// Extend IncomingMessage to include cookies property
declare module 'http' {
  interface IncomingMessage {
    cookies?: Record<string, string | undefined>;
  }
}
