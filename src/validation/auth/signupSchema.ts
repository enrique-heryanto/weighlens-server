import { z } from 'zod';

export const signupSchema = z.object({
  body: z
    .object({
      name: z
        .string({
          required_error: 'Name is required.',
          invalid_type_error: 'Name must be a string.',
        })
        .min(2, 'Name must be at least 2 characters long.'),
      username: z
        .string({
          required_error: 'Username is required.',
          invalid_type_error: 'Username must be a string.',
        })
        .min(3, 'Username must be at least 3 characters long.')
        .max(20, 'Username must not exceed 20 characters.')
        .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores.'),
      email: z
        .string({
          required_error: 'Email is required.',
          invalid_type_error: 'Email must be a string.',
        })
        .email('Please provide a valid email address.'),
      password: z
        .string({
          required_error: 'Password is required.',
          invalid_type_error: 'Password must be a string.',
        })
        .min(8, 'Password must be at least 8 characters long.')
        .max(128, 'Password must not exceed 128 characters.'),
      confirm_password: z.string({
        required_error: 'Confirm Password is required.',
        invalid_type_error: 'Confirm Password must be a string.',
      }),
    })
    .refine((data) => data.password === data.confirm_password, {
      message: 'Passwords do not match.',
      path: ['confirm_password'],
    }),
});

export type SignupSchemaType = z.infer<typeof signupSchema>;
