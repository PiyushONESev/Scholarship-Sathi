import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { AgentTrace } from '../models/AgentTrace.model.js';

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

  const trace = await AgentTrace.create({
    sessionId,
    userId,
    runId,
    agentName,
    eventType,
    status,
    toolName,
    toolInput: safeInput,
    toolOutputSummary: safeOutput,
    errorMessage: safeError,
    durationMs
  });

  const dto = {
    id: trace._id.toString(),
    runId: trace.runId,
    agentName: trace.agentName,
    eventType: trace.eventType,
    status: trace.status,
    toolName: trace.toolName,
    toolInput: trace.toolInput,
    toolOutputSummary: trace.toolOutputSummary,
    errorMessage: trace.errorMessage,
    durationMs: trace.durationMs,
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

  // Single-use atomic pop
  streamTickets.delete(hash);

  if (Date.now() > record.expiresAt) return null;
  if (record.sessionId !== sessionId) return null;

  return record;
}
