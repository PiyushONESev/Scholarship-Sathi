import { z } from 'zod';

export const documentIdParamSchema = z.object({
  documentId: z.string().uuid('Invalid documentId')
});

export const listDocumentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});
