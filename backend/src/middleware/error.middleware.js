import { env } from '../config/env.js';

export class AppError extends Error {
  constructor(statusCode, code, message, details = []) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
      details: []
    }
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details || []
      }
    });
  }

  // Multer file size error
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'FILE_TOO_LARGE',
        message: 'Uploaded file exceeds the maximum allowed size of 5 MB.',
        details: []
      }
    });
  }

  // PostgreSQL invalid UUID / Mongoose CastError
  if (err?.code === '22P02' || err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid identifier format.',
        details: [{ path: err.path || 'id', message: 'Invalid UUID format' }]
      }
    });
  }

  // PostgreSQL unique violation / Mongoose duplicate key
  if (err?.code === '23505' || err?.code === 11000) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'A user with this email already exists.',
        details: []
      }
    });
  }

  console.error('Unhandled error:', env.NODE_ENV === 'production' ? err.message : err);

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected internal error occurred.',
      details: []
    }
  });
}
