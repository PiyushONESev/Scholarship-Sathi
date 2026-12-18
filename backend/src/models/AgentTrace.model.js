import mongoose from 'mongoose';

const agentTraceSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResearchSession', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    runId: { type: String, required: true },
    agentName: {
      type: String,
      enum: ['ResearchPlanner', 'WebResearch', 'DocumentResearch', 'Verification', 'Report', 'System'],
      required: true
    },
    eventType: {
      type: String,
      enum: ['AGENT_STARTED', 'TOOL_CALLED', 'TOOL_RESULT', 'AGENT_COMPLETED', 'AGENT_FAILED'],
      required: true
    },
    status: { type: String, enum: ['running', 'success', 'empty', 'error'], required: true },
    toolName: { type: String, default: null },
    toolInput: { type: mongoose.Schema.Types.Mixed, default: null },
    toolOutputSummary: { type: mongoose.Schema.Types.Mixed, default: null },
    errorMessage: { type: String, default: null },
    durationMs: { type: Number, default: null },
    timestamp: { type: Date, default: Date.now }
  },
  { collection: 'agent_traces' }
);

agentTraceSchema.index({ userId: 1, sessionId: 1, timestamp: 1 });
agentTraceSchema.index({ sessionId: 1, timestamp: 1 });
agentTraceSchema.index({ sessionId: 1, runId: 1, timestamp: 1 });

export const AgentTrace = mongoose.model('AgentTrace', agentTraceSchema);
