import { z } from 'zod';
import { query as dbQuery } from '../config/db.js';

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
 * 1) User-owned uploaded document_chunks (strictly scoped by user_id)
 * 2) Curated internal scholarship_kb table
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
    const docQuery = documentIds.length > 0
      ? dbQuery(
          `SELECT c.document_id, d.filename, c.chunk_index, c.text,
                  ts_rank(c.tsv, plainto_tsquery('english', $3)) AS rank
           FROM document_chunks c
           JOIN documents d ON d.id = c.document_id
           WHERE c.user_id = $1 AND c.document_id = ANY($2::uuid[])
           ORDER BY rank DESC, c.chunk_index ASC
           LIMIT 30`,
          [userId, documentIds, query]
        )
      : dbQuery(
          `SELECT c.document_id, d.filename, c.chunk_index, c.text,
                  ts_rank(c.tsv, plainto_tsquery('english', $2)) AS rank
           FROM document_chunks c
           JOIN documents d ON d.id = c.document_id
           WHERE c.user_id = $1
           ORDER BY rank DESC, c.chunk_index ASC
           LIMIT 30`,
          [userId, query]
        );

    const kbQuery = dbQuery(
      `SELECT id, name, provider, country, education_levels, fields_of_study,
              award_amount, deadline, eligibility_summary, official_url,
              ts_rank(tsv, plainto_tsquery('english', $1)) AS rank
       FROM scholarship_kb
       ORDER BY rank DESC
       LIMIT 50`,
      [query]
    );

    const [docRes, kbRes] = await Promise.all([docQuery, kbQuery]);
    const candidates = [];

    for (const row of docRes.rows) {
      const score = Number(row.rank || 0) + scoreTextOverlap(row.text, terms);
      if (score > 0 || documentIds.length > 0) {
        candidates.push({
          sourceType: 'uploaded_document',
          documentId: row.document_id,
          title: row.filename,
          chunkIndex: row.chunk_index,
          excerpt: row.text.slice(0, 500),
          score: score + 0.5,
          officialUrl: null
        });
      }
    }

    for (const kb of kbRes.rows) {
      const combined = `${kb.name} ${kb.provider} ${kb.country} ${(kb.education_levels || []).join(' ')} ${(kb.fields_of_study || []).join(' ')} ${kb.eligibility_summary}`;
      const score = Number(kb.rank || 0) + scoreTextOverlap(combined, terms);
      if (score > 0) {
        candidates.push({
          sourceType: 'internal_kb',
          documentId: kb.id,
          title: `${kb.name} (${kb.provider})`,
          chunkIndex: 0,
          excerpt: `Award: ${kb.award_amount}. Deadline: ${kb.deadline}. Eligibility: ${kb.eligibility_summary}`.slice(0, 500),
          score,
          officialUrl: kb.official_url || null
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
