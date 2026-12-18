import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { connectDB, disconnectDB, getDbStatus } from '../src/config/db.js';
import { documentIdParamSchema } from '../src/validators/document.validator.js';
import { sessionIdParamSchema, createPlanSchema, structuredReportSchema } from '../src/validators/research.validator.js';

test('connectDB handles missing DATABASE_URL gracefully and reports disconnected', async () => {
  const connected = await connectDB('');
  assert.equal(connected, false);
  assert.equal(getDbStatus(), 'disconnected');
});

test('connectDB handles unreachable PostgreSQL URI gracefully without crashing', async () => {
  const connected = await connectDB('postgresql://postgres:bad@127.0.0.1:59999/postgres');
  assert.equal(connected, false);
  assert.equal(getDbStatus(), 'disconnected');
  await disconnectDB();
});

test('UUID validators accept valid UUIDs and reject legacy Mongo ObjectIds', () => {
  const uuid = crypto.randomUUID();
  assert.equal(documentIdParamSchema.safeParse({ documentId: uuid }).success, true);
  assert.equal(sessionIdParamSchema.safeParse({ sessionId: uuid }).success, true);
  assert.equal(
    createPlanSchema.safeParse({
      question: 'Which scholarships fund Masters in Computer Science?',
      documentIds: [uuid]
    }).success,
    true
  );

  assert.equal(documentIdParamSchema.safeParse({ documentId: '507f1f77bcf86cd799439011' }).success, false);
  assert.equal(sessionIdParamSchema.safeParse({ sessionId: '507f1f77bcf86cd799439011' }).success, false);
});

test('structuredReportSchema provides mandatory disclaimer default', () => {
  const parsed = structuredReportSchema.parse({
    title: 'Scholarship Report',
    executiveSummary: 'Summary of verified findings.'
  });
  assert.match(parsed.disclaimer, /does not guarantee eligibility/i);
});
