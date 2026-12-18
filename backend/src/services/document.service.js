import path from 'node:path';
import pdfParse from 'pdf-parse';
import { DocumentModel } from '../models/Document.model.js';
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
  const doc = await DocumentModel.create({
    userId,
    filename: path.basename(file.originalname),
    mimeType: file.mimetype,
    sizeBytes: file.size,
    rawTextLength: extractedText.length,
    chunks
  });

  return {
    id: doc._id.toString(),
    filename: doc.filename,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    chunkCount: doc.chunks.length,
    createdAt: doc.createdAt
  };
}

export async function listUserDocuments({ userId, page = 1, limit = 20 }) {
  const skip = (page - 1) * limit;
  const [docs, totalItems] = await Promise.all([
    DocumentModel.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('filename mimeType sizeBytes chunks createdAt')
      .lean(),
    DocumentModel.countDocuments({ userId })
  ]);

  const items = docs.map((d) => ({
    id: d._id.toString(),
    filename: d.filename,
    mimeType: d.mimeType,
    sizeBytes: d.sizeBytes,
    chunkCount: (d.chunks || []).length,
    createdAt: d.createdAt
  }));

  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items,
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
  const doc = await DocumentModel.findById(documentId);
  if (!doc) {
    throw new AppError(404, 'NOT_FOUND', 'Document not found.');
  }
  if (doc.userId.toString() !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to delete this document.');
  }

  await doc.deleteOne();
  return { deletedId: documentId };
}

export async function verifyDocumentOwnership({ userId, documentIds = [] }) {
  if (!documentIds.length) return [];

  const uniqueIds = [...new Set(documentIds)];
  const docs = await DocumentModel.find({ _id: { $in: uniqueIds } })
    .select('_id userId')
    .lean();

  if (docs.length !== uniqueIds.length) {
    throw new AppError(404, 'NOT_FOUND', 'One or more referenced documents were not found.');
  }

  for (const doc of docs) {
    if (doc.userId.toString() !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to one or more referenced documents.');
    }
  }

  return uniqueIds;
}
