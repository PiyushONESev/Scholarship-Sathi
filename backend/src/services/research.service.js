import crypto from 'node:crypto';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error.middleware.js';
import { verifyDocumentOwnership } from './document.service.js';
import { emitSessionStatus, recordTrace } from './trace.service.js';
import { plannerGraph, executionGraph } from '../agents/graph.js';

function assertSessionOwnership(session, userId) {
  if (!session) {
    throw new AppError(404, 'NOT_FOUND', 'Research session not found.');
  }
  if (session.user_id !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to access this research session.');
  }
}

async function reconcileStaleRun(session) {
  if (
    session &&
    session.status === 'RUNNING' &&
    session.run_started_at &&
    Date.now() - new Date(session.run_started_at).getTime() > env.STALE_RUN_THRESHOLD_MS
  ) {
    const staleRunId = session.active_run_id || 'unknown';
    const recoveryError = {
      agent: 'System',
      message: 'EXECUTION_TIMEOUT: Stale run exceeded maximum threshold and was recovered.',
      recoverable: false,
      timestamp: new Date().toISOString()
    };

    const nextErrors = [...(session.errors || []), recoveryError];
    await query(
      `UPDATE research_sessions
       SET status = 'FAILED', active_run_id = NULL, errors = $1::jsonb, updated_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(nextErrors), session.id]
    );

    session.status = 'FAILED';
    session.active_run_id = null;
    session.errors = nextErrors;

    await recordTrace({
      sessionId: session.id,
      userId: session.user_id,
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
  const userRes = await query('SELECT profile FROM users WHERE id = $1 LIMIT 1', [userId]);
  const profileSnapshot = { ...(userRes.rows[0]?.profile || {}), ...(profileOverride || {}) };
  const title = question.slice(0, 72) + (question.length > 72 ? '...' : '');

  const { rows } = await query(
    `INSERT INTO research_sessions (
       user_id, title, original_question, document_ids, profile_snapshot, status, plan_approved
     )
     VALUES ($1, $2, $3, $4::uuid[], $5::jsonb, 'PLAN_READY', FALSE)
     RETURNING *`,
    [userId, title, question, verifiedDocIds, JSON.stringify(profileSnapshot)]
  );

  const session = rows[0];
  const runId = `plan-${crypto.randomUUID()}`;

  const result = await plannerGraph.invoke({
    sessionId: session.id,
    userId,
    runId,
    mode: 'plan_only',
    userProfile: profileSnapshot,
    documentIds: verifiedDocIds,
    originalQuestion: question
  });

  await query(
    `UPDATE research_sessions
     SET research_plan = $1::jsonb, updated_at = NOW()
     WHERE id = $2`,
    [JSON.stringify(result.researchPlan), session.id]
  );

  return {
    id: session.id,
    title: session.title,
    status: session.status,
    planApproved: session.plan_approved,
    documentIds: session.document_ids || [],
    originalQuestion: session.original_question,
    researchPlan: result.researchPlan,
    createdAt: session.created_at
  };
}

export async function updateResearchPlan({ userId, sessionId, objective, subQuestions, approve = false }) {
  const { rows } = await query('SELECT * FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
  const session = rows[0];
  assertSessionOwnership(session, userId);

  if (!['PLAN_READY', 'PLAN_APPROVED'].includes(session.status)) {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Cannot edit plan while session is in ${session.status} state.`);
  }

  const nextPlan = { objective, subQuestions };
  const nextStatus = approve ? 'PLAN_APPROVED' : 'PLAN_READY';
  const approvedAt = approve ? new Date() : null;

  const updated = await query(
    `UPDATE research_sessions
     SET research_plan = $1::jsonb,
         plan_approved = $2,
         status = $3,
         approved_at = $4,
         updated_at = NOW()
     WHERE id = $5 AND user_id = $6
     RETURNING status, plan_approved, approved_at, research_plan`,
    [JSON.stringify(nextPlan), Boolean(approve), nextStatus, approvedAt, sessionId, userId]
  );

  const row = updated.rows[0];
  return {
    status: row.status,
    planApproved: row.plan_approved,
    approvedAt: row.approved_at,
    researchPlan: row.research_plan
  };
}

export async function approveResearchPlan({ userId, sessionId }) {
  const { rows } = await query('SELECT * FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
  const session = rows[0];
  assertSessionOwnership(session, userId);

  if (!['PLAN_READY', 'PLAN_APPROVED'].includes(session.status)) {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Cannot approve plan while session is in ${session.status} state.`);
  }

  if (!session.plan_approved) {
    const updated = await query(
      `UPDATE research_sessions
       SET plan_approved = TRUE, status = 'PLAN_APPROVED', approved_at = NOW(), updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, status, plan_approved, approved_at`,
      [sessionId, userId]
    );
    const row = updated.rows[0];
    return {
      sessionId: row.id,
      status: row.status,
      planApproved: row.plan_approved,
      approvedAt: row.approved_at
    };
  }

  return {
    sessionId: session.id,
    status: session.status,
    planApproved: session.plan_approved,
    approvedAt: session.approved_at
  };
}

async function runGraphInBackground({ sessionId, userId, runId, followUpQuestion = null }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.RESEARCH_RUN_TIMEOUT_MS);

  let finalStatus = 'FAILED';
  try {
    const { rows } = await query('SELECT * FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
    const session = rows[0];
    if (!session) return;

    const result = await Promise.race([
      executionGraph.invoke({
        sessionId,
        userId,
        runId,
        mode: followUpQuestion ? 'follow_up' : 'execute_research',
        userProfile: session.profile_snapshot || {},
        documentIds: session.document_ids || [],
        originalQuestion: session.original_question,
        followUpQuestion,
        researchPlan: session.research_plan
      }),
      new Promise((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('Research execution timed out.')));
      })
    ]);

    const errors = result.errors || [];
    const hasFindings = (result.webFindings?.length || 0) + (result.docFindings?.length || 0) > 0;
    finalStatus = errors.length > 0 ? (hasFindings || result.finalReport ? 'PARTIAL_FAILURE' : 'FAILED') : 'COMPLETED';

    let reportId = session.report_id;
    let followUps = session.follow_ups || [];

    if (result.finalReport) {
      const reportRes = await query(
        `INSERT INTO research_reports (
           session_id, user_id, run_id, title, executive_summary,
           scholarships, conflicts_section, unanswered_questions, warnings, disclaimer
         )
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10)
         RETURNING id`,
        [
          sessionId,
          userId,
          runId,
          result.finalReport.title,
          result.finalReport.executiveSummary,
          JSON.stringify(result.finalReport.scholarships || []),
          JSON.stringify(result.finalReport.conflictsSection || []),
          result.finalReport.unansweredQuestions || [],
          result.finalReport.warnings || [],
          result.finalReport.disclaimer
        ]
      );
      reportId = reportRes.rows[0].id;

      if (followUpQuestion) {
        followUps = [
          ...followUps,
          {
            id: `fu-${crypto.randomUUID().slice(0, 8)}`,
            runId,
            question: followUpQuestion,
            answerSummary: result.finalReport.executiveSummary,
            citations: (result.citations || []).map((c) => c.sourceId),
            createdAt: new Date().toISOString()
          }
        ];
      }
    }

    await query(
      `UPDATE research_sessions
       SET report_id = $1,
           citations = $2::jsonb,
           errors = $3::jsonb,
           follow_ups = $4::jsonb,
           status = $5,
           active_run_id = NULL,
           updated_at = NOW()
       WHERE id = $6`,
      [
        reportId,
        JSON.stringify(result.citations || []),
        JSON.stringify(errors),
        JSON.stringify(followUps),
        finalStatus,
        sessionId
      ]
    );
  } catch (err) {
    finalStatus = 'FAILED';
    const failError = {
      agent: 'System',
      message: err.message || 'Execution failed',
      recoverable: false,
      timestamp: new Date().toISOString()
    };
    await query(
      `UPDATE research_sessions
       SET status = 'FAILED',
           active_run_id = NULL,
           errors = COALESCE(errors, '[]'::jsonb) || $1::jsonb,
           updated_at = NOW()
       WHERE id = $2`,
      [JSON.stringify([failError]), sessionId]
    ).catch(() => {});
  } finally {
    clearTimeout(timeout);
    emitSessionStatus(sessionId, { status: finalStatus, runId });
  }
}

export async function startResearchExecution({ userId, sessionId, documentIds, idempotencyKey }) {
  const { rows } = await query('SELECT * FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
  const existing = rows[0];
  assertSessionOwnership(existing, userId);
  await reconcileStaleRun(existing);

  if (idempotencyKey && existing.idempotency_keys?.includes(idempotencyKey)) {
    return { sessionId, runId: existing.active_run_id || 'idempotent', status: existing.status };
  }
  if (existing.status === 'RUNNING') {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'A research run is already in progress for this session.');
  }
  if (existing.status === 'PLAN_READY' || !existing.plan_approved) {
    throw new AppError(409, 'PLAN_NOT_APPROVED', 'Research plan must be reviewed and approved before execution.');
  }
  if (existing.status !== 'PLAN_APPROVED') {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', `Cannot execute research from ${existing.status} state.`);
  }

  const verifiedDocIds = documentIds ? await verifyDocumentOwnership({ userId, documentIds }) : existing.document_ids;
  const runId = `run-${crypto.randomUUID()}`;

  const locked = await query(
    `UPDATE research_sessions
     SET status = 'RUNNING',
         active_run_id = $1,
         run_started_at = NOW(),
         document_ids = $2::uuid[],
         idempotency_keys = CASE WHEN $3::text IS NOT NULL THEN array_append(idempotency_keys, $3::text) ELSE idempotency_keys END,
         updated_at = NOW()
     WHERE id = $4 AND user_id = $5 AND status = 'PLAN_APPROVED'
     RETURNING id`,
    [runId, verifiedDocIds, idempotencyKey || null, sessionId, userId]
  );

  if (locked.rowCount === 0) {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'Unable to acquire execution lock for this session.');
  }

  setImmediate(() => {
    runGraphInBackground({ sessionId, userId, runId });
  });

  return { sessionId, runId, status: 'RUNNING' };
}

export async function startFollowUp({ userId, sessionId, question, idempotencyKey }) {
  const { rows } = await query('SELECT * FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
  const existing = rows[0];
  assertSessionOwnership(existing, userId);
  await reconcileStaleRun(existing);

  if (idempotencyKey && existing.idempotency_keys?.includes(idempotencyKey)) {
    return { sessionId, runId: existing.active_run_id || 'idempotent', status: existing.status };
  }
  if (existing.status === 'RUNNING') {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'A research run is already in progress.');
  }
  if (!['COMPLETED', 'PARTIAL_FAILURE'].includes(existing.status)) {
    throw new AppError(409, 'INVALID_STATE_TRANSITION', 'Follow-ups require COMPLETED or PARTIAL_FAILURE status.');
  }

  const runId = `run-${crypto.randomUUID()}`;
  const locked = await query(
    `UPDATE research_sessions
     SET status = 'RUNNING',
         active_run_id = $1,
         run_started_at = NOW(),
         idempotency_keys = CASE WHEN $2::text IS NOT NULL THEN array_append(idempotency_keys, $2::text) ELSE idempotency_keys END,
         updated_at = NOW()
     WHERE id = $3 AND user_id = $4 AND status IN ('COMPLETED', 'PARTIAL_FAILURE')
     RETURNING id`,
    [runId, idempotencyKey || null, sessionId, userId]
  );

  if (locked.rowCount === 0) {
    throw new AppError(409, 'RUN_ALREADY_IN_PROGRESS', 'Unable to acquire execution lock.');
  }

  setImmediate(() => {
    runGraphInBackground({ sessionId, userId, runId, followUpQuestion: question });
  });

  return { sessionId, runId, status: 'RUNNING' };
}

export async function getResearchSession({ userId, sessionId }) {
  const { rows } = await query('SELECT * FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
  const session = rows[0];
  assertSessionOwnership(session, userId);
  await reconcileStaleRun(session);

  let report = null;
  if (session.report_id) {
    const repRes = await query('SELECT * FROM research_reports WHERE id = $1 LIMIT 1', [session.report_id]);
    report = repRes.rows[0] || null;
  }

  return {
    id: session.id,
    title: session.title,
    status: session.status,
    planApproved: session.plan_approved,
    activeRunId: session.active_run_id,
    documentIds: session.document_ids || [],
    originalQuestion: session.original_question,
    researchPlan: session.research_plan,
    report: report
      ? {
          title: report.title,
          executiveSummary: report.executive_summary,
          scholarships: report.scholarships,
          conflictsSection: report.conflicts_section,
          unansweredQuestions: report.unanswered_questions,
          warnings: report.warnings,
          disclaimer: report.disclaimer
        }
      : null,
    citations: session.citations || [],
    errors: session.errors || [],
    followUps: session.follow_ups || [],
    createdAt: session.created_at,
    updatedAt: session.updated_at
  };
}

export async function listUserSessions({ userId, page = 1, limit = 20, status }) {
  const offset = (page - 1) * limit;
  const params = status ? [userId, status, limit, offset] : [userId, limit, offset];
  const whereClause = status ? 'WHERE user_id = $1 AND status = $2' : 'WHERE user_id = $1';
  const limitParam = status ? '$3' : '$2';
  const offsetParam = status ? '$4' : '$3';

  const countParams = status ? [userId, status] : [userId];

  const [rowsRes, countRes] = await Promise.all([
    query(
      `SELECT id, title, status, created_at, updated_at
       FROM research_sessions
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      params
    ),
    query(`SELECT COUNT(*)::int AS total FROM research_sessions ${whereClause}`, countParams)
  ]);

  const totalItems = countRes.rows[0]?.total || 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items: rowsRes.rows.map((s) => ({
      id: s.id,
      title: s.title,
      status: s.status,
      createdAt: s.created_at,
      updatedAt: s.updated_at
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
  const sessionRes = await query('SELECT id, user_id FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
  assertSessionOwnership(sessionRes.rows[0], userId);

  const offset = (page - 1) * limit;
  const whereClause = runId ? 'WHERE session_id = $1 AND run_id = $2' : 'WHERE session_id = $1';
  const params = runId ? [sessionId, runId, limit, offset] : [sessionId, limit, offset];
  const limitParam = runId ? '$3' : '$2';
  const offsetParam = runId ? '$4' : '$3';
  const countParams = runId ? [sessionId, runId] : [sessionId];

  const [tracesRes, countRes] = await Promise.all([
    query(
      `SELECT id, run_id, agent_name, event_type, status, tool_name,
              tool_input, tool_output_summary, error_message, duration_ms, timestamp
       FROM agent_traces
       ${whereClause}
       ORDER BY timestamp ASC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      params
    ),
    query(`SELECT COUNT(*)::int AS total FROM agent_traces ${whereClause}`, countParams)
  ]);

  const totalItems = countRes.rows[0]?.total || 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items: tracesRes.rows.map((t) => ({
      id: t.id,
      runId: t.run_id,
      agentName: t.agent_name,
      eventType: t.event_type,
      status: t.status,
      toolName: t.tool_name,
      toolInput: t.tool_input,
      toolOutputSummary: t.tool_output_summary,
      errorMessage: t.error_message,
      durationMs: t.duration_ms,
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
  const { rows } = await query('SELECT id, user_id FROM research_sessions WHERE id = $1 LIMIT 1', [sessionId]);
  assertSessionOwnership(rows[0], userId);
}
