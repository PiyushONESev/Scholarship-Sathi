import {
  createUploadedDocument,
  listUserDocuments,
  deleteUserDocument
} from '../services/document.service.js';
import { AppError } from '../middleware/error.middleware.js';

export async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'No file uploaded in field "file".'));
    }
    const document = await createUploadedDocument({ userId: req.user.id, file: req.file });
    res.status(201).json({ success: true, data: { document } });
  } catch (err) {
    next(err);
  }
}

export async function listDocuments(req, res, next) {
  try {
    const result = await listUserDocuments({
      userId: req.user.id,
      page: req.query.page,
      limit: req.query.limit
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function deleteDocument(req, res, next) {
  try {
    const result = await deleteUserDocument({
      userId: req.user.id,
      documentId: req.params.documentId
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
