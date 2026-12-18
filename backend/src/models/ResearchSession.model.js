import mongoose from 'mongoose';

const subQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    question: { type: String, required: true },
    sourceTargets: [{ type: String, enum: ['web', 'documents'] }],
    searchQueries: [{ type: String }],
    enabled: { type: Boolean, default: true }
  },
  { _id: false }
);

const citationSchema = new mongoose.Schema(
  {
    sourceId: { type: String, required: true },
    sourceType: { type: String, enum: ['web', 'uploaded_document', 'internal_kb'], required: true },
    title: { type: String, required: true },
    url: { type: String, default: null },
    documentId: { type: String, default: null },
    chunkIndex: { type: Number, default: null },
    snippet: { type: String, default: '' },
    isMock: { type: Boolean, default: false },
    retrievedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const sessionErrorSchema = new mongoose.Schema(
  {
    agent: { type: String, required: true },
    message: { type: String, required: true },
    recoverable: { type: Boolean, default: true },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const followUpSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    runId: { type: String, required: true },
    question: { type: String, required: true },
    answerSummary: { type: String, required: true },
    citations: [{ type: String }],
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const researchSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    originalQuestion: { type: String, required: true },
    documentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Document' }],
    profileSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ['PLAN_READY', 'PLAN_APPROVED', 'RUNNING', 'COMPLETED', 'PARTIAL_FAILURE', 'FAILED'],
      default: 'PLAN_READY',
      index: true
    },
    planApproved: { type: Boolean, default: false },
    approvedAt: { type: Date, default: null },
    activeRunId: { type: String, default: null },
    runStartedAt: { type: Date, default: null },
    idempotencyKeys: [{ type: String }],
    researchPlan: {
      objective: { type: String, default: '' },
      subQuestions: { type: [subQuestionSchema], default: [] }
    },
    reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResearchReport', default: null },
    citations: { type: [citationSchema], default: [] },
    errors: { type: [sessionErrorSchema], default: [] },
    followUps: { type: [followUpSchema], default: [] }
  },
  { timestamps: true, collection: 'research_sessions', suppressReservedKeysWarning: true }
);

researchSessionSchema.index({ userId: 1, createdAt: -1 });
researchSessionSchema.index({ userId: 1, status: 1, createdAt: -1 });

export const ResearchSession = mongoose.model('ResearchSession', researchSessionSchema);
