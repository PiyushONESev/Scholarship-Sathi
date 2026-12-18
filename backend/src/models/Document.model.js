import mongoose from 'mongoose';

const chunkSchema = new mongoose.Schema(
  {
    chunkIndex: { type: Number, required: true },
    text: { type: String, required: true },
    keywords: [{ type: String }]
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    filename: { type: String, required: true, trim: true },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf', 'text/plain', 'text/markdown', 'text/x-markdown']
    },
    sizeBytes: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
    rawTextLength: { type: Number, required: true, min: 1 },
    chunks: { type: [chunkSchema], default: [] }
  },
  { timestamps: true }
);

documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ 'chunks.text': 'text', filename: 'text' });

export const DocumentModel = mongoose.model('Document', documentSchema);
