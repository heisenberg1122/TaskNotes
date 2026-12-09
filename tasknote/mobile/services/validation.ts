import { z } from 'zod';
export const email = z
  .string()
  .trim()
  .email('Enter a valid email.')
  .transform((v) => v.toLowerCase());
export const password = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(128)
  .regex(/[A-Z]/, 'Include an uppercase letter.')
  .regex(/[a-z]/, 'Include a lowercase letter.')
  .regex(/\d/, 'Include a number.');
export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.') });
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  email,
  password,
});
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + 'T00:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'Choose a real date.');
export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Add a task title.').max(160),
  description: z.string().max(10000),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  dueDate: dateSchema.optional(),
  reminderAt: z.string().datetime({ offset: true }).optional(),
  linkedNoteId: z.string().uuid().optional(),
});
export const noteSchema = z.object({
  title: z.string().trim().min(1, 'Add a note title.').max(160),
  content: z.string().max(30000),
  category: z.string().trim().min(1).max(40),
  color: z.enum(['sand', 'blue', 'mint', 'rose', 'lavender']),
  isPinned: z.boolean(),
});
