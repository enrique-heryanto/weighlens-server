import { z } from 'zod';

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().trim().min(1, 'Refresh token is required'),
  }),
});

export type RefreshTokenSchemaType = z.infer<typeof refreshTokenSchema>;
