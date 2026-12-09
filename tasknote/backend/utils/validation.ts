import { z } from 'zod';
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + 'T00:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'Use a real calendar date (YYYY-MM-DD).');
export const taskFields = z
  .object({
    title: z.string().trim().min(1).max(160),
    description: z.string().max(10000),
    status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    dueDate: date.nullable().optional(),
    reminderAt: z.string().datetime({ offset: true }).nullable().optional(),
    linkedNoteId: z.string().uuid().nullable().optional(),
  })
  .strict();
export const taskCreate = taskFields.extend({
  description: taskFields.shape.description.default(''),
  status: taskFields.shape.status.default('PENDING'),
  priority: taskFields.shape.priority.default('MEDIUM'),
});
export const taskPatch = taskFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field.');
export const noteFields = z
  .object({
    title: z.string().trim().min(1).max(160),
    content: z.string().max(30000),
    category: z.string().trim().min(1).max(40),
    color: z.enum(['sand', 'blue', 'mint', 'rose', 'lavender']),
    isPinned: z.boolean(),
  })
  .strict();
export const noteCreate = noteFields.extend({
  content: noteFields.shape.content.default(''),
  category: noteFields.shape.category.default('Personal'),
  color: noteFields.shape.color.default('sand'),
  isPinned: noteFields.shape.isPinned.default(false),
});
export const notePatch = noteFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field.');
export const idSchema = z.string().uuid();
export const statusSchema = z
  .object({ status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']) })
  .strict();
export const linkSchema = z.object({ linkedNoteId: z.string().uuid() }).strict();
export const pageSchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    cursor: z.string().max(2048).optional(),
  })
  .strict();
