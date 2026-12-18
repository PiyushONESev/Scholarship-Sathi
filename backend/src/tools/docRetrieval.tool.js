import { z } from 'zod';
import { DocumentModel } from '../models/Document.model.js';
import { ScholarshipKB } from '../models/ScholarshipKB.model.js';

const docRetrievalInputSchema = z.object({
  query: z.string().trim().min(2).max(300),
  userId: z.string().min(1),
  documentIds: z.array(z.string()).optional().default([]),
  topK: z.number().int().min(1).max(10).default(5)
});

function scoreTextOverlap(text, terms) {
  const lower = text.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (lower.includes(term)) {
      score += 1;
    }
  }
  return score;
}

/**
 * Retrieves relevant excerpts from:
 * 1) User-owned uploaded documents (strictly scoped by userId)
 * 2) Curated internal ScholarshipKB collection
 */
export async function docRetrievalTool(rawInput) {
  const parsed = docRetrievalInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      status: 'error',
      query: String(rawInput?.query || ''),
      results: [],
      error: 'Invalid document retrieval input parameters'
    };
  }

  const { query, userId, documentIds, topK } = parsed.data;
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  try {
    const docFilter = { userId };
    if (documentIds.length > 0) {
      docFilter._id = { $in: documentIds };
    }

    const [userDocs, kbEntries] = await Promise.all([
      DocumentModel.find(docFilter).select('filename chunks').lean(),
      ScholarshipKB.find({}).limit(50).lean()
    ]);

    const candidates = [];

    for (const doc of userDocs) {
      for (const chunk of doc.chunks || []) {
        const score = scoreTextOverlap(chunk.text, terms);
        if (score > 0 || documentIds.length > 0) {
          candidates.push({
            sourceType: 'uploaded_document',
            documentId: doc._id.toString(),
            title: doc.filename,
            chunkIndex: chunk.chunkIndex,
            excerpt: chunk.text.slice(0, 500),
            score: score + 0.5, // slight boost for user-uploaded docs
            officialUrl: null
          });
        }
      }
    }

    for (const kb of kbEntries) {
      const combined = `${kb.name} ${kb.provider} ${kb.country} ${(kb.educationLevels || []).join(' ')} ${(kb.fieldsOfStudy || []).join(' ')} ${kb.eligibilitySummary}`;
      const score = scoreTextOverlap(combined, terms);
      if (score > 0) {
        candidates.push({
          sourceType: 'internal_kb',
          documentId: kb._id.toString(),
          title: `${kb.name} (${kb.provider})`,
          chunkIndex: 0,
          excerpt: `Award: ${kb.awardAmount}. Deadline: ${kb.deadline}. Eligibility: ${kb.eligibilitySummary}`.slice(0, 500),
          score,
          officialUrl: kb.officialUrl || null
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    const results = candidates.slice(0, topK);

    return {
      status: results.length > 0 ? 'success' : 'empty',
      query,
      results,
      error: null
    };
  } catch (err) {
    return {
      status: 'error',
      query,
      results: [],
      error: err.message || 'Document retrieval failed'
    };
  }
}
