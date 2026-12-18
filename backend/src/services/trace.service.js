import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { query } from '../config/db.js';

const traceEmitter = new EventEmitter();
traceEmitter.setMaxListeners(100);

// In-memory store for single-use 30s SSE stream tickets (SHA-256 hashed keys)
const streamTickets = new Map();

function sanitizeValue(val) {
  if (val == null) return val;
  if (typeof val === 'string') {
    return val
      .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]')
      .replace(/(api_key|apikey|token|password|secret)=[^&\s]+/gi, '$1=[REDACTED]')
      .slice(0, 400);
  }
  if (Array.isArray(val)) {
    return val.slice(0, 10).map(sanitizeValue);
  }
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (/password|secret|token|apikey|api_key|authorization/i.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeValue(v);
      }
    }
    return out;
  }
  return val;
}

export async function recordTrace({
  sessionId,
  userId,
  runId,
  agentName,
  eventType,
  status,
  toolName = null,
  toolInput = null,
  toolOutputSummary = null,
  errorMessage = null,
  durationMs = null
}) {
  const safeInput = sanitizeValue(toolInput);
  const safeOutput = sanitizeValue(toolOutputSummary);
  const safeError = errorMessage ? sanitizeValue(String(errorMessage)) : null;

  const { rows } = await query(
    `INSERT INTO agent_traces (
       session_id, user_id, run_id, agent_name, event_type, status,
       tool_name, tool_input, tool_output_summary, error_message, duration_ms
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11)
     RETURNING id, run_id, agent_name, event_type, status, tool_name,
               tool_input, tool_output_summary, error_message, duration_ms, timestamp`,
    [
      sessionId,
      userId,
      runId,
      agentName,
      eventType,
      status,
      toolName,
      safeInput !== null ? JSON.stringify(safeInput) : null,
      safeOutput !== null ? JSON.stringify(safeOutput) : null,
      safeError,
      durationMs
    ]
  );

  const trace = rows[0];
  const dto = {
    id: trace.id,
    runId: trace.run_id,
    agentName: trace.agent_name,
    eventType: trace.event_type,
    status: trace.status,
    toolName: trace.tool_name,
    toolInput: trace.tool_input,
    toolOutputSummary: trace.tool_output_summary,
    errorMessage: trace.error_message,
    durationMs: trace.duration_ms,
    timestamp: trace.timestamp
  };

  traceEmitter.emit(`session:${sessionId}`, { event: 'trace', data: dto });
  return dto;
}

export function emitSessionStatus(sessionId, { status, runId }) {
  traceEmitter.emit(`session:${sessionId}`, {
    event: 'status',
    data: { status, runId }
  });
}

export function subscribeToSessionTraces(sessionId, listener) {
  const channel = `session:${sessionId}`;
  traceEmitter.on(channel, listener);
  return () => traceEmitter.off(channel, listener);
}

export function issueStreamTicket({ userId, sessionId }) {
  const rawTicket = `st_${crypto.randomBytes(32).toString('hex')}`;
  const hash = crypto.createHash('sha256').update(rawTicket).digest('hex');

  streamTickets.set(hash, {
    userId,
    sessionId,
    expiresAt: Date.now() + 30_000
  });

  return { ticket: rawTicket, expiresInSeconds: 30 };
}

export function consumeStreamTicket(rawTicket, sessionId) {
  if (!rawTicket) return null;
  const hash = crypto.createHash('sha256').update(rawTicket).digest('hex');
  const record = streamTickets.get(hash);
  if (!record) return null;

  streamTickets.delete(hash);

  if (Date.now() > record.expiresAt) return null;
  if (record.sessionId !== sessionId) return null;

  return record;
}
