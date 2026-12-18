import { z } from 'zod';

const profileSchema = z
  .object({
    educationLevel: z.string().trim().max(80).nullable().optional(),
    country: z.string().trim().max(80).nullable().optional(),
    fieldOfStudy: z.string().trim().max(120).nullable().optional(),
    gpaOrPercentage: z.string().trim().max(40).nullable().optional(),
    targetYear: z.coerce.number().int().min(2024).max(2035).nullable().optional()
  })
  .optional();

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  profile: profileSchema
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});
