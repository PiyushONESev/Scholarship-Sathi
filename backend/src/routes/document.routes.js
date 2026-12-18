import { Router } from 'express';
import { uploadDocument, listDocuments, deleteDocument } from '../controllers/document.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { uploadMiddleware } from '../middleware/upload.middleware.js';
import { aiActionLimiter } from '../middleware/rateLimit.middleware.js';
import { documentIdParamSchema, listDocumentsQuerySchema } from '../validators/document.validator.js';

const router = Router();

router.use(requireAuth);

router.post('/', aiActionLimiter, uploadMiddleware.single('file'), uploadDocument);
router.get('/', validate(listDocumentsQuerySchema, 'query'), listDocuments);
router.delete('/:documentId', validate(documentIdParamSchema, 'params'), deleteDocument);

export default router;
