import { z } from 'zod';

export const logoutSchema = z.object({
  body: z.object({
    refreshToken: z.string().optional(), // Optional because user might not have one
  }),
});

export type LogoutSchemaType = z.infer<typeof logoutSchema>;
