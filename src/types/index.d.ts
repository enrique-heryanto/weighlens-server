// This file uses declaration merging to add a custom property to the Express Request type.
import { User as PrismaUser } from '@prisma/client';

declare global {
  namespace Express {
    export interface User extends PrismaUser {}

    export interface Request {
      user?: User | { userId: string };
    }
  }
}
