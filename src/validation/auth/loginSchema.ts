import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    login: z
      .string({
        required_error: 'Login is required.',
        invalid_type_error: 'Login must be a string.',
      })
      .min(1, 'Login is required.')
      .refine(
        (value) => {
          // Check if it's an email or username
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          const usernameRegex = /^[a-zA-Z0-9_]+$/;

          return emailRegex.test(value) || usernameRegex.test(value);
        },
        {
          message: 'Login must be a valid email or username (letters, numbers, and underscores only).',
        }
      ),
    password: z
      .string({
        required_error: 'Password is required.',
        invalid_type_error: 'Password must be a string.',
      })
      .min(1, 'Password is required.'),
  }),
});

export type LoginSchemaType = z.infer<typeof loginSchema>;
