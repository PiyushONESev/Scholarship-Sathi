import { Router } from 'express';
import {
  createPlan,
  patchPlan,
  approvePlan,
  executeResearch,
  followUpResearch,
  getSession,
  listSessions,
  getTraces,
  createStreamTicket,
  streamTraces
} from '../controllers/research.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { aiActionLimiter } from '../middleware/rateLimit.middleware.js';
import {
  sessionIdParamSchema,
  createPlanSchema,
  updatePlanSchema,
  approvePlanSchema,
  executeResearchSchema,
  followUpSchema,
  listSessionsQuerySchema,
  listTracesQuerySchema
} from '../validators/research.validator.js';

const router = Router();

// SSE stream supports either Bearer header or single-use ?ticket=
router.get('/:sessionId/stream', validate(sessionIdParamSchema, 'params'), streamTraces);

router.use(requireAuth);

router.post('/plan', aiActionLimiter, validate(createPlanSchema), createPlan);
router.get('/', validate(listSessionsQuerySchema, 'query'), listSessions);
router.get('/:sessionId', validate(sessionIdParamSchema, 'params'), getSession);
router.patch(
  '/:sessionId/plan',
  validate(sessionIdParamSchema, 'params'),
  validate(updatePlanSchema),
  patchPlan
);
router.post(
  '/:sessionId/approve',
  validate(sessionIdParamSchema, 'params'),
  validate(approvePlanSchema),
  approvePlan
);
router.post(
  '/:sessionId/execute',
  aiActionLimiter,
  validate(sessionIdParamSchema, 'params'),
  validate(executeResearchSchema),
  executeResearch
);
router.post(
  '/:sessionId/followup',
  aiActionLimiter,
  validate(sessionIdParamSchema, 'params'),
  validate(followUpSchema),
  followUpResearch
);
router.get(
  '/:sessionId/traces',
  validate(sessionIdParamSchema, 'params'),
  validate(listTracesQuerySchema, 'query'),
  getTraces
);
router.post('/:sessionId/stream-ticket', validate(sessionIdParamSchema, 'params'), createStreamTicket);

export default router;
