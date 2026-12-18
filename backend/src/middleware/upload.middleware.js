import path from 'node:path';
import multer from 'multer';
import { AppError } from './error.middleware.js';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.md']);
const ALLOWED_MIMES = new Set(['application/pdf', 'text/plain', 'text/markdown', 'text/x-markdown']);

const storage = multer.memoryStorage();

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(mime)) {
      return cb(
        new AppError(
          415,
          'UNSUPPORTED_FILE_TYPE',
          'Only PDF (.pdf), plain text (.txt), and Markdown (.md) files are allowed.'
        )
      );
    }
    return cb(null, true);
  }
});

/**
 * Validates actual file content (magic bytes / UTF-8 text check) to reject
 * disguised binaries, executables, or unsafe payloads.
 */
export function validateUploadedFileBuffer(file) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Uploaded file is empty.');
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  const buf = file.buffer;

  if (ext === '.pdf') {
    const header = buf.subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      throw new AppError(
        415,
        'UNSUPPORTED_FILE_TYPE',
        'File content does not match a valid PDF signature.'
      );
    }
    return;
  }

  // Reject null bytes and common executable/archive magic headers in text/md uploads
  if (buf.includes(0x00)) {
    throw new AppError(
      415,
      'UNSUPPORTED_FILE_TYPE',
      'Binary content is not allowed in text or Markdown uploads.'
    );
  }

  const twoBytes = buf.subarray(0, 2).toString('ascii');
  const fourBytes = buf.subarray(0, 4).toString('hex');
  if (twoBytes === 'MZ' || twoBytes === 'PK' || fourBytes === '7f454c46') {
    throw new AppError(
      415,
      'UNSUPPORTED_FILE_TYPE',
      'Executable or archive payloads are not permitted.'
    );
  }
}
