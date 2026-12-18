import { z } from 'zod';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const documentIdParamSchema = z.object({
  documentId: z.string().regex(objectIdRegex, 'Invalid documentId')
});

export const listDocumentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20)
});
