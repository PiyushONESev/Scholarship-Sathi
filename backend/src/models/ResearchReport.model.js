import mongoose from 'mongoose';

const conflictPositionSchema = new mongoose.Schema(
  {
    value: { type: String, required: true },
    sourceId: { type: String, required: true },
    sourceLabel: { type: String, required: true }
  },
  { _id: false }
);

const conflictSchema = new mongoose.Schema(
  {
    conflictId: { type: String, required: true },
    scholarshipName: { type: String, required: true },
    field: { type: String, required: true },
    description: { type: String, required: true },
    positions: { type: [conflictPositionSchema], default: [] },
    resolutionNote: { type: String, default: '' }
  },
  { _id: false }
);

const reportScholarshipSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    awardSummary: { type: String, default: '' },
    deadline: { type: String, default: null },
    eligibilityAssessment: {
      status: {
        type: String,
        enum: ['likely_eligible', 'partially_matches', 'insufficient_info', 'ineligible_indicator'],
        default: 'insufficient_info'
      },
      notes: { type: String, default: '' }
    },
    confidence: { type: String, enum: ['high', 'medium', 'low'], default: 'low' },
    citations: [{ type: String }]
  },
  { _id: false }
);

const researchReportSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResearchSession', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    runId: { type: String, required: true },
    title: { type: String, required: true },
    executiveSummary: { type: String, required: true },
    scholarships: { type: [reportScholarshipSchema], default: [] },
    conflictsSection: { type: [conflictSchema], default: [] },
    unansweredQuestions: [{ type: String }],
    warnings: [{ type: String }],
    disclaimer: {
      type: String,
      default:
        'ScholarshipSaathi provides research assistance only and does not guarantee eligibility or scholarship award. Always verify details on official provider portals.'
    }
  },
  { timestamps: true, collection: 'research_reports' }
);

export const ResearchReport = mongoose.model('ResearchReport', researchReportSchema);
