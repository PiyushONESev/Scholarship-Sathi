import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB, disconnectDB, getDbStatus } from '../src/config/db.js';
import { User } from '../src/models/User.model.js';
import { DocumentModel } from '../src/models/Document.model.js';
import { ResearchSession } from '../src/models/ResearchSession.model.js';
import { AgentTrace } from '../src/models/AgentTrace.model.js';
import { ResearchReport } from '../src/models/ResearchReport.model.js';

const oid = () => new mongoose.Types.ObjectId();

test('connectDB handles missing MONGODB_URI gracefully and reports disconnected', async () => {
  const connected = await connectDB('');
  assert.equal(connected, false);
  assert.equal(getDbStatus(), 'disconnected');
});

test('connectDB handles unreachable URI gracefully without crashing', async () => {
  const connected = await connectDB('mongodb://127.0.0.1:27999/nonexistent?serverSelectionTimeoutMS=500');
  assert.equal(connected, false);
  assert.equal(getDbStatus(), 'disconnected');
  await disconnectDB();
});

test('User model validates required fields and toSafeJSON omits passwordHash', () => {
  const valid = new User({
    name: 'Aarav Sharma',
    email: 'AARAV@Example.com',
    passwordHash: '$2a$10$hashedpasswordvalue'
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.email, 'aarav@example.com');
  const safe = valid.toSafeJSON();
  assert.equal(safe.passwordHash, undefined);
  assert.equal(safe.email, 'aarav@example.com');

  const invalid = new User({ name: 'No Email' });
  const err = invalid.validateSync();
  assert.ok(err.errors.email);
  assert.ok(err.errors.passwordHash);
});

test('DocumentModel enforces sizeBytes <= 5MB and allowed mimeType', () => {
  const valid = new DocumentModel({
    userId: oid(),
    filename: 'scholarship.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    rawTextLength: 500,
    chunks: [{ chunkIndex: 0, text: 'DAAD scholarship details', keywords: ['daad'] }]
  });
  assert.equal(valid.validateSync(), undefined);

  const tooLarge = new DocumentModel({
    userId: oid(),
    filename: 'huge.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 6 * 1024 * 1024,
    rawTextLength: 500
  });
  assert.ok(tooLarge.validateSync().errors.sizeBytes);

  const badMime = new DocumentModel({
    userId: oid(),
    filename: 'script.exe',
    mimeType: 'application/x-msdownload',
    sizeBytes: 100,
    rawTextLength: 10
  });
  assert.ok(badMime.validateSync().errors.mimeType);
});

test('ResearchSession model enforces status enum and ownership', () => {
  const valid = new ResearchSession({
    userId: oid(),
    title: 'Germany CS Scholarships',
    originalQuestion: 'Which scholarships fund MS in Germany?',
    status: 'PLAN_READY'
  });
  assert.equal(valid.validateSync(), undefined);

  const badStatus = new ResearchSession({
    userId: oid(),
    title: 'Bad',
    originalQuestion: 'Question?',
    status: 'UNKNOWN_STATE'
  });
  assert.ok(badStatus.validateSync().errors.status);
});

test('AgentTrace and ResearchReport models validate enums and defaults', () => {
  const trace = new AgentTrace({
    sessionId: oid(),
    userId: oid(),
    runId: 'run-1',
    agentName: 'WebResearch',
    eventType: 'TOOL_CALLED',
    status: 'running',
    toolName: 'web_search'
  });
  assert.equal(trace.validateSync(), undefined);

  const badTrace = new AgentTrace({
    sessionId: oid(),
    userId: oid(),
    runId: 'run-1',
    agentName: 'UnknownAgent',
    eventType: 'TOOL_CALLED',
    status: 'running'
  });
  assert.ok(badTrace.validateSync().errors.agentName);

  const report = new ResearchReport({
    sessionId: oid(),
    userId: oid(),
    runId: 'run-1',
    title: 'Scholarship Report',
    executiveSummary: 'Summary of verified findings.'
  });
  assert.equal(report.validateSync(), undefined);
  assert.match(report.disclaimer, /does not guarantee eligibility/i);
});
