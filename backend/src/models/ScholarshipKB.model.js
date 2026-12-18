import mongoose from 'mongoose';

const scholarshipKBSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    provider: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    educationLevels: [{ type: String }],
    fieldsOfStudy: [{ type: String }],
    awardAmount: { type: String, required: true },
    deadline: { type: String, required: true },
    eligibilitySummary: { type: String, required: true },
    officialUrl: { type: String, required: true },
    lastVerifiedAt: { type: Date, default: Date.now }
  },
  { timestamps: true, collection: 'scholarship_kb' }
);

scholarshipKBSchema.index({ name: 'text', provider: 'text', eligibilitySummary: 'text', country: 'text' });

export const ScholarshipKB = mongoose.model('ScholarshipKB', scholarshipKBSchema);
