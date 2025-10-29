import { z } from 'zod';

export const googleTokenSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Authorization code is required'),
    redirect_uri: z.string().url('Valid redirect URI is required'),
  }),
});

export type GoogleTokenSchemaType = {
  body: z.infer<typeof googleTokenSchema.shape.body>;
};
