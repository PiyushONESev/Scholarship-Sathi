import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error.middleware.js';
import {
  createResearchPlan,
  updateResearchPlan,
  approveResearchPlan,
  startResearchExecution,
  startFollowUp,
  getResearchSession,
  listUserSessions,
  listSessionTraces,
  assertSessionOwnerOnly
} from '../services/research.service.js';
import {
  issueStreamTicket,
  consumeStreamTicket,
  subscribeToSessionTraces
} from '../services/trace.service.js';

export async function createPlan(req, res, next) {
  try {
    const session = await createResearchPlan({
      userId: req.user.id,
      question: req.body.question,
      documentIds: req.body.documentIds,
      profileOverride: req.body.profileOverride
    });
    res.status(201).json({ success: true, data: { session } });
  } catch (err) {
    next(err);
  }
}

export async function patchPlan(req, res, next) {
  try {
    const result = await updateResearchPlan({
      userId: req.user.id,
      sessionId: req.params.sessionId,
      objective: req.body.objective,
      subQuestions: req.body.subQuestions,
      approve: req.body.approve
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function approvePlan(req, res, next) {
  try {
    const result = await approveResearchPlan({
      userId: req.user.id,
      sessionId: req.params.sessionId
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function executeResearch(req, res, next) {
  try {
    const result = await startResearchExecution({
      userId: req.user.id,
      sessionId: req.params.sessionId,
      documentIds: req.body?.documentIds,
      idempotencyKey: req.headers['idempotency-key']
    });
    res.status(202).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function followUpResearch(req, res, next) {
  try {
    const result = await startFollowUp({
      userId: req.user.id,
      sessionId: req.params.sessionId,
      question: req.body.question,
      idempotencyKey: req.headers['idempotency-key']
    });
    res.status(202).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getSession(req, res, next) {
  try {
    const session = await getResearchSession({
      userId: req.user.id,
      sessionId: req.params.sessionId
    });
    res.status(200).json({ success: true, data: { session } });
  } catch (err) {
    next(err);
  }
}

export async function listSessions(req, res, next) {
  try {
    const result = await listUserSessions({
      userId: req.user.id,
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getTraces(req, res, next) {
  try {
    const result = await listSessionTraces({
      userId: req.user.id,
      sessionId: req.params.sessionId,
      page: req.query.page,
      limit: req.query.limit,
      runId: req.query.runId
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function createStreamTicket(req, res, next) {
  try {
    await assertSessionOwnerOnly({ userId: req.user.id, sessionId: req.params.sessionId });
    const ticketData = issueStreamTicket({
      userId: req.user.id,
      sessionId: req.params.sessionId
    });
    res.status(201).json({ success: true, data: ticketData });
  } catch (err) {
    next(err);
  }
}

export async function streamTraces(req, res, next) {
  try {
    const sessionId = req.params.sessionId;
    let userId = null;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const payload = jwt.verify(authHeader.slice(7).trim(), env.JWT_SECRET, { algorithms: ['HS256'] });
        userId = payload.sub;
      } catch {
        return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired authorization token.'));
      }
    } else if (req.query.ticket) {
      const ticket = consumeStreamTicket(String(req.query.ticket), sessionId);
      if (!ticket) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Invalid, expired, or already-used stream ticket.'));
      }
      userId = ticket.userId;
    } else {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authorization header or stream ticket is required.'));
    }

    await assertSessionOwnerOnly({ userId, sessionId });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 15_000);

    const unsubscribe = subscribeToSessionTraces(sessionId, ({ event, data }) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    });

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
      res.end();
    });
  } catch (err) {
    next(err);
  }
}
