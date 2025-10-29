import { PrismaClient } from '@prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
}

export const prisma = global.prisma || new PrismaClient();

// Ensure that the Prisma Client is only instantiated once in development
if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
