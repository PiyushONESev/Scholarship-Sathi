import crypto from 'node:crypto';
import path from 'node:path';
import pdfParse from 'pdf-parse';
import { query, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middleware/error.middleware.js';
import { validateUploadedFileBuffer } from '../middleware/upload.middleware.js';

function chunkText(text, chunkSize = 800, overlap = 100) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const chunks = [];
  let start = 0;
  let index = 0;

  while (start < cleaned.length) {
    const slice = cleaned.slice(start, start + chunkSize);
    const keywords = Array.from(
      new Set(
        slice
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 4)
      )
    ).slice(0, 15);

    chunks.push({ chunkIndex: index, text: slice, keywords });
    index += 1;
    if (start + chunkSize >= cleaned.length) break;
    start += chunkSize - overlap;
  }

  return chunks;
}

export async function createUploadedDocument({ userId, file }) {
  validateUploadedFileBuffer(file);

  const ext = path.extname(file.originalname || '').toLowerCase();
  let extractedText = '';

  if (ext === '.pdf') {
    try {
      const parsed = await pdfParse(file.buffer);
      extractedText = (parsed.text || '').trim();
    } catch {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Unable to parse PDF. Encrypted or corrupted PDFs are not supported.'
      );
    }

    if (!extractedText) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'No extractable text found in PDF. Scanned image-only PDFs are not supported.'
      );
    }
  } else {
    extractedText = file.buffer.toString('utf8').trim();
    if (!extractedText) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Uploaded text file contains no readable content.');
    }
  }

  const chunks = chunkText(extractedText);
  const documentId = crypto.randomUUID();
  const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageBucket = env.SUPABASE_STORAGE_BUCKET;
  const storagePath = `${userId}/${documentId}/${safeName}`;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error: uploadError } = await supabase.storage
      .from(storageBucket)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false
      });

    if (uploadError) {
      throw new AppError(502, 'EXTERNAL_API_ERROR', `Failed to store file in Supabase Storage: ${uploadError.message}`);
    }
  }

  try {
    const created = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO documents (id, user_id, filename, mime_type, size_bytes, raw_text_length, storage_bucket, storage_path)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, filename, mime_type, size_bytes, created_at`,
        [documentId, userId, path.basename(file.originalname), file.mimetype, file.size, extractedText.length, storageBucket, storagePath]
      );

      for (const chunk of chunks) {
        await client.query(
          `INSERT INTO document_chunks (document_id, user_id, chunk_index, text, keywords)
           VALUES ($1, $2, $3, $4, $5)`,
          [documentId, userId, chunk.chunkIndex, chunk.text, chunk.keywords]
        );
      }

      return rows[0];
    });

    return {
      id: created.id,
      filename: created.filename,
      mimeType: created.mime_type,
      sizeBytes: created.size_bytes,
      chunkCount: chunks.length,
      createdAt: created.created_at
    };
  } catch (err) {
    // Compensating rollback: remove uploaded object if PostgreSQL insert fails
    if (supabase) {
      await supabase.storage.from(storageBucket).remove([storagePath]).catch(() => {});
    }
    throw err;
  }
}

export async function listUserDocuments({ userId, page = 1, limit = 20 }) {
  const offset = (page - 1) * limit;
  const [rowsResult, countResult] = await Promise.all([
    query(
      `SELECT d.id, d.filename, d.mime_type, d.size_bytes, d.created_at,
              COUNT(c.id)::int AS chunk_count
       FROM documents d
       LEFT JOIN document_chunks c ON c.document_id = d.id
       WHERE d.user_id = $1
       GROUP BY d.id
       ORDER BY d.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    ),
    query('SELECT COUNT(*)::int AS total FROM documents WHERE user_id = $1', [userId])
  ]);

  const totalItems = countResult.rows[0]?.total || 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items: rowsResult.rows.map((d) => ({
      id: d.id,
      filename: d.filename,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes,
      chunkCount: d.chunk_count,
      createdAt: d.created_at
    })),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    }
  };
}

export async function deleteUserDocument({ userId, documentId }) {
  const { rows } = await query(
    'SELECT id, user_id, storage_bucket, storage_path FROM documents WHERE id = $1 LIMIT 1',
    [documentId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Document not found.');
  }

  const doc = rows[0];
  if (doc.user_id !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to delete this document.');
  }

  await query('DELETE FROM documents WHERE id = $1 AND user_id = $2', [documentId, userId]);

  const supabase = getSupabaseAdmin();
  if (supabase && doc.storage_path) {
    await supabase.storage
      .from(doc.storage_bucket || env.SUPABASE_STORAGE_BUCKET)
      .remove([doc.storage_path])
      .catch(() => {});
  }

  return { deletedId: documentId };
}

export async function verifyDocumentOwnership({ userId, documentIds = [] }) {
  if (!documentIds.length) return [];

  const uniqueIds = [...new Set(documentIds)];
  const { rows } = await query(
    'SELECT id, user_id FROM documents WHERE id = ANY($1::uuid[])',
    [uniqueIds]
  );

  if (rows.length !== uniqueIds.length) {
    throw new AppError(404, 'NOT_FOUND', 'One or more referenced documents were not found.');
  }

  for (const doc of rows) {
    if (doc.user_id !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to one or more referenced documents.');
    }
  }

  return uniqueIds;
}
