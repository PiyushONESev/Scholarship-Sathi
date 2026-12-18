import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ResearchSession } from '../models/ResearchSession.model.js';
import { ResearchReport } from '../models/ResearchReport.model.js';
import { AgentTrace } from '../models/AgentTrace.model.js';
import { User } from '../models/User.model.js';
import { AppError } from '../middleware/error.middleware.js';
import { verifyDocumentOwnership } from './document.service.js';
import { emitSessionStatus, recordTrace } from './trace.service.js';
import { plannerGraph, executionGraph } from '../agents/graph.js';

function assertSessionOwnership(session, userId) {
  if (!session) {
    throw new AppError(404, 'NOT_FOUND', 'Research session not found.');
  }
  if (session.userId.toString() !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to access this research session.');
  }
}

async function reconcileStaleRun(session) {
  if (
    session &&
    session.status === 'RUNNING' &&
    session.runStartedAt &&
    Date.now() - new Date(session.runStartedAt).getTime() > env.STALE_RUN_THRESHOLD_MS
  ) {
    const staleRunId = session.activeRunId || 'unknown';
    session.status = 'FAILED';
    session.activeRunId = null;
    session.errors.push({
      agent: 'System',
      message: 'EXECUTION_TIMEOUT: Stale run exceeded maximum threshold and was recovered.',
      recoverable: false,
      timestamp: new Date()
    });
    await session.save();
    await recordTrace({
      sessionId: session._id.toString(),
      userId: session.userId.toString(),
      runId: staleRunId,
      agentName: 'System',
      eventType: 'AGENT_FAILED',
      status: 'error',
      errorMessage: 'EXECUTION_TIMEOUT: Stale run recovered by watchdog.'
    });
  }
}

export async function createResearchPlan({ userId, question, documentIds = [], profileOverride }) {
  const verifiedDocIds = await verifyDocumentOwnership({ userId, documentIds });
  const user = await User.findById(userId).select('profile').lean();
  const profileSnapshot = { ...(user?.profile || {}), ...(profileOverride || {}) };

  const session = await ResearchSession.create({
    userId,
    title: question.slice(0, 72) + (question.length > 72 ? '...' : ''),
    originalQuestion: question,
    documentIds: verifiedDocIds,
    profileSnapshot,
    status: 'PLAN_READY',
    planApproved: false
  });

  const runId = `plan-${crypto.randomUUID()}`;
  const result = await plannerGraph.invoke({
    sessionId: session._id.toString(),
    userId,
    runId,
    mode: 'plan_only',
    userProfile: profileSnapshot,
    documentIds: verifiedDocIds,
    originalQuestion: question
  });

  session.researchPlan = result.researchPlan;
  await session.save();

  return {
    id: session._id.toString(),
    title: session.title,
    status: session.status,
    planApproved: session.planApproved,
    documentIds: session.documentIds.map((id) => id.toString()),
    originalQuestion: session.originalQuestion,
    researchPlan: session.researchPlan,
    createdAt: session.createdAt
  };
}

export async function updateResearchPlan({ userId, sessionId, objective, subQuestions, approve = false }) {
  const session = await ResearchSession.findById(sessionId);
  assertSessionOwnership(session, userId);

  if (!['PLAN_READY', 'PLAN_APPROVED'].includes(session.status)) {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Cannot edit plan while session is in ${session.status} state.`);
  }

  session.researchPlan = { objective, subQuestions };
  session.planApproved = Boolean(approve);
  session.status = approve ? 'PLAN_APPROVED' : 'PLAN_READY';
  session.approvedAt = approve ? new Date() : null;
  await session.save();

  return {
    status: session.status,
    planApproved: session.planApproved,
    approvedAt: session.approvedAt,
    researchPlan: session.researchPlan
  };
}

export async function approveResearchPlan({ userId, sessionId }) {
  const session = await ResearchSession.findById(sessionId);
  assertSessionOwnership(session, userId);

  if (!['PLAN_READY', 'PLAN_APPROVED'].includes(session.status)) {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Cannot approve plan while session is in ${session.status} state.`);
  }

  if (!session.planApproved) {
    session.planApproved = true;
    session.status = 'PLAN_APPROVED';
    session.approvedAt = new Date();
    await session.save();
  }

  return {
    sessionId: session._id.toString(),
    status: session.status,
    planApproved: session.planApproved,
    approvedAt: session.approvedAt
  };
}

async function runGraphInBackground({ sessionId, userId, runId, followUpQuestion = null }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.RESEARCH_RUN_TIMEOUT_MS);

  let finalStatus = 'FAILED';
  try {
    const session = await ResearchSession.findById(sessionId);
    if (!session) return;

    const result = await Promise.race([
      executionGraph.invoke({
        sessionId,
        userId,
        runId,
        mode: followUpQuestion ? 'follow_up' : 'execute_research',
        userProfile: session.profileSnapshot || {},
        documentIds: (session.documentIds || []).map((id) => id.toString()),
        originalQuestion: session.originalQuestion,
        followUpQuestion,
        researchPlan: session.researchPlan
      }),
      new Promise((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('Research execution timed out.')));
      })
    ]);

    const errors = result.errors || [];
    const hasFindings = (result.webFindings?.length || 0) + (result.docFindings?.length || 0) > 0;
    finalStatus = errors.length > 0 ? (hasFindings || result.finalReport ? 'PARTIAL_FAILURE' : 'FAILED') : 'COMPLETED';

    if (result.finalReport) {
      const reportDoc = await ResearchReport.create({
        sessionId,
        userId,
        runId,
        ...result.finalReport
      });
      session.reportId = reportDoc._id;

      if (followUpQuestion) {
        session.followUps.push({
          id: `fu-${crypto.randomUUID().slice(0, 8)}`,
          runId,
          question: followUpQuestion,
          answerSummary: result.finalReport.executiveSummary,
          citations: (result.citations || []).map((c) => c.sourceId),
          createdAt: new Date()
        });
      }
    }

    session.citations = result.citations || [];
    session.errors = errors;
    session.status = finalStatus;
    session.activeRunId = null;
    await session.save();
  } catch (err) {
    finalStatus = 'FAILED';
    await ResearchSession.findByIdAndUpdate(sessionId, {
      status: 'FAILED',
      activeRunId: null,
      $push: {
        errors: {
          agent: 'System',
          message: err.message || 'Execution failed',
          recoverable: false,
          timestamp: new Date()
        }
      }
    }).catch(() => {});
  } finally {
    clearTimeout(timeout);
    emitSessionStatus(sessionId, { status: finalStatus, runId });
  }
}

export async function startResearchExecution({ userId, sessionId, documentIds, idempotencyKey }) {
  const existing = await ResearchSession.findById(sessionId);
  assertSessionOwnership(existing, userId);
  await reconcileStaleRun(existing);

  if (idempotencyKey && existing.idempotencyKeys?.includes(idempotencyKey)) {
    return { sessionId, runId: existing.activeRunId || 'idempotent', status: existing.status };
  }

  if (existing.status === 'RUNNING') {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'A research run is already in progress for this session.');
  }
  if (existing.status === 'PLAN_READY' || !existing.planApproved) {
    throw new AppError(409, 'PLAN_NOT_APPROVED', 'Research plan must be reviewed and approved before execution.');
  }
  if (existing.status !== 'PLAN_APPROVED') {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Cannot execute research from ${existing.status} state.`);
  }

  const verifiedDocIds = documentIds ? await verifyDocumentOwnership({ userId, documentIds }) : existing.documentIds;
  const runId = `run-${crypto.randomUUID()}`;

  const locked = await ResearchSession.findOneAndUpdate(
    { _id: sessionId, userId, status: 'PLAN_APPROVED' },
    {
      status: 'RUNNING',
      activeRunId: runId,
      runStartedAt: new Date(),
      documentIds: verifiedDocIds,
      ...(idempotencyKey ? { $push: { idempotencyKeys: idempotencyKey } } : {})
    },
    { new: true }
  );

  if (!locked) {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'Unable to acquire execution lock for this session.');
  }

  setImmediate(() => {
    runGraphInBackground({ sessionId, userId, runId });
  });

  return { sessionId, runId, status: 'RUNNING' };
}

export async function startFollowUp({ userId, sessionId, question, idempotencyKey }) {
  const existing = await ResearchSession.findById(sessionId);
  assertSessionOwnership(existing, userId);
  await reconcileStaleRun(existing);

  if (idempotencyKey && existing.idempotencyKeys?.includes(idempotencyKey)) {
    return { sessionId, runId: existing.activeRunId || 'idempotent', status: existing.status };
  }
  if (existing.status === 'RUNNING') {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'A research run is already in progress.');
  }
  if (!['COMPLETED', 'PARTIAL_FAILURE'].includes(existing.status)) {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Follow-ups require COMPLETED or PARTIAL_FAILURE status.`);
  }

  const runId = `run-${crypto.randomUUID()}`;
  const locked = await ResearchSession.findOneAndUpdate(
    { _id: sessionId, userId, status: { $in: ['COMPLETED', 'PARTIAL_FAILURE'] } },
    {
      status: 'RUNNING',
      activeRunId: runId,
      runStartedAt: new Date(),
      ...(idempotencyKey ? { $push: { idempotencyKeys: idempotencyKey } } : {})
    },
    { new: true }
  );

  if (!locked) {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'Unable to acquire execution lock.');
  }

  setImmediate(() => {
    runGraphInBackground({ sessionId, userId, runId, followUpQuestion: question });
  });

  return { sessionId, runId, status: 'RUNNING' };
}

export async function getResearchSession({ userId, sessionId }) {
  const session = await ResearchSession.findById(sessionId);
  assertSessionOwnership(session, userId);
  await reconcileStaleRun(session);

  const report = session.reportId ? await ResearchReport.findById(session.reportId).lean() : null;

  return {
    id: session._id.toString(),
    title: session.title,
    status: session.status,
    planApproved: session.planApproved,
    activeRunId: session.activeRunId,
    documentIds: (session.documentIds || []).map((id) => id.toString()),
    originalQuestion: session.originalQuestion,
    researchPlan: session.researchPlan,
    report: report
      ? {
          title: report.title,
          executiveSummary: report.executiveSummary,
          scholarships: report.scholarships,
          conflictsSection: report.conflictsSection,
          unansweredQuestions: report.unansweredQuestions,
          warnings: report.warnings,
          disclaimer: report.disclaimer
        }
      : null,
    citations: session.citations || [],
    errors: session.errors || [],
    followUps: session.followUps || [],
    createdAt: session.createdAt,
    updatedAt: session.updatedAt
  };
}

export async function listUserSessions({ userId, page = 1, limit = 20, status }) {
  const filter = { userId };
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [sessions, totalItems] = await Promise.all([
    ResearchSession.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('title status createdAt updatedAt')
      .lean(),
    ResearchSession.countDocuments(filter)
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items: sessions.map((s) => ({
      id: s._id.toString(),
      title: s.title,
      status: s.status,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt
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

export async function listSessionTraces({ userId, sessionId, page = 1, limit = 50, runId }) {
  const session = await ResearchSession.findById(sessionId).select('userId').lean();
  assertSessionOwnership(session, userId);

  const filter = { sessionId };
  if (runId) filter.runId = runId;

  const skip = (page - 1) * limit;
  const [traces, totalItems] = await Promise.all([
    AgentTrace.find(filter).sort({ timestamp: 1 }).skip(skip).limit(limit).lean(),
    AgentTrace.countDocuments(filter)
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items: traces.map((t) => ({
      id: t._id.toString(),
      runId: t.runId,
      agentName: t.agentName,
      eventType: t.eventType,
      status: t.status,
      toolName: t.toolName,
      toolInput: t.toolInput,
      toolOutputSummary: t.toolOutputSummary,
      errorMessage: t.errorMessage,
      durationMs: t.durationMs,
      timestamp: t.timestamp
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

export async function assertSessionOwnerOnly({ userId, sessionId }) {
  const session = await ResearchSession.findById(sessionId).select('userId').lean();
  assertSessionOwnership(session, userId);
}
