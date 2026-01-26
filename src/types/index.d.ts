// This file uses declaration merging to add a custom property to the Express Request type.
import { User as PrismaUser } from '@prisma/client';

declare global {
  namespace Express {
    interface User extends PrismaUser {}
  }
}
