-- ScholarshipSaathi PostgreSQL Schema (Supabase)
-- Run in Supabase SQL Editor or via psql

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

-- 2. Documents (metadata + Supabase Storage reference)
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf', 'text/plain', 'text/markdown', 'text/x-markdown')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes >= 1 AND size_bytes <= 5242880),
  raw_text_length INTEGER NOT NULL CHECK (raw_text_length >= 1),
  storage_bucket TEXT NOT NULL DEFAULT 'scholarship-documents',
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_user_created ON documents (user_id, created_at DESC);

-- 3. Document Chunks (full-text search indexed)
CREATE TABLE IF NOT EXISTS document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  text TEXT NOT NULL,
  keywords TEXT[] NOT NULL DEFAULT '{}',
  tsv TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', text)) STORED
);

CREATE INDEX IF NOT EXISTS idx_doc_chunks_doc_idx ON document_chunks (document_id, chunk_index);
CREATE INDEX IF NOT EXISTS idx_doc_chunks_user ON document_chunks (user_id);
CREATE INDEX IF NOT EXISTS idx_doc_chunks_tsv ON document_chunks USING GIN (tsv);

-- 4. Curated Scholarship Knowledge Base
CREATE TABLE IF NOT EXISTS scholarship_kb (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  country TEXT NOT NULL,
  education_levels TEXT[] NOT NULL DEFAULT '{}',
  fields_of_study TEXT[] NOT NULL DEFAULT '{}',
  award_amount TEXT NOT NULL,
  deadline TEXT NOT NULL,
  eligibility_summary TEXT NOT NULL,
  official_url TEXT NOT NULL,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  tsv TSVECTOR GENERATED ALWAYS AS (
    to_tsvector(
      'english',
      coalesce(name, '') || ' ' ||
      coalesce(provider, '') || ' ' ||
      coalesce(country, '') || ' ' ||
      coalesce(eligibility_summary, '')
    )
  ) STORED
);

CREATE INDEX IF NOT EXISTS idx_scholarship_kb_tsv ON scholarship_kb USING GIN (tsv);

-- 5. Research Sessions
CREATE TABLE IF NOT EXISTS research_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  original_question TEXT NOT NULL,
  document_ids UUID[] NOT NULL DEFAULT '{}',
  profile_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'PLAN_READY' CHECK (
    status IN ('PLAN_READY', 'PLAN_APPROVED', 'RUNNING', 'COMPLETED', 'PARTIAL_FAILURE', 'FAILED')
  ),
  plan_approved BOOLEAN NOT NULL DEFAULT FALSE,
  approved_at TIMESTAMPTZ,
  active_run_id TEXT,
  run_started_at TIMESTAMPTZ,
  idempotency_keys TEXT[] NOT NULL DEFAULT '{}',
  research_plan JSONB NOT NULL DEFAULT '{"objective":"","subQuestions":[]}'::jsonb,
  report_id UUID,
  citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  follow_ups JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_created ON research_sessions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_user_status ON research_sessions (user_id, status, created_at DESC);

-- 6. Research Reports
CREATE TABLE IF NOT EXISTS research_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES research_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL,
  title TEXT NOT NULL,
  executive_summary TEXT NOT NULL,
  scholarships JSONB NOT NULL DEFAULT '[]'::jsonb,
  conflicts_section JSONB NOT NULL DEFAULT '[]'::jsonb,
  unanswered_questions TEXT[] NOT NULL DEFAULT '{}',
  warnings TEXT[] NOT NULL DEFAULT '{}',
  disclaimer TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_session ON research_reports (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_user ON research_reports (user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_sessions_report'
  ) THEN
    ALTER TABLE research_sessions
      ADD CONSTRAINT fk_sessions_report
      FOREIGN KEY (report_id) REFERENCES research_reports(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 7. Agent Execution Traces
CREATE TABLE IF NOT EXISTS agent_traces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES research_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL,
  agent_name TEXT NOT NULL CHECK (
    agent_name IN ('ResearchPlanner', 'WebResearch', 'DocumentResearch', 'Verification', 'Report', 'System')
  ),
  event_type TEXT NOT NULL CHECK (
    event_type IN ('AGENT_STARTED', 'TOOL_CALLED', 'TOOL_RESULT', 'AGENT_COMPLETED', 'AGENT_FAILED')
  ),
  status TEXT NOT NULL CHECK (status IN ('running', 'success', 'empty', 'error')),
  tool_name TEXT,
  tool_input JSONB,
  tool_output_summary JSONB,
  error_message TEXT,
  duration_ms INTEGER,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_traces_user_session_ts ON agent_traces (user_id, session_id, timestamp ASC);
CREATE INDEX IF NOT EXISTS idx_traces_session_run_ts ON agent_traces (session_id, run_id, timestamp ASC);

-- Defense-in-depth: Enable RLS with default-deny for public/anon PostgREST access.
-- Backend connects via DATABASE_URL / SUPABASE_SERVICE_ROLE_KEY and enforces req.user.id ownership.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholarship_kb ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_traces ENABLE ROW LEVEL SECURITY;
