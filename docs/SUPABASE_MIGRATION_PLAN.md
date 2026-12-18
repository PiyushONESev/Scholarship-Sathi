# ScholarshipSaathi — MongoDB to Supabase PostgreSQL Migration Plan

> **Status:** Audit & Planning Only (No application code modified)  
> **Scope:** Migrate persistence from MongoDB Atlas + Mongoose to Supabase PostgreSQL + Private Supabase Storage while preserving the exact REST/SSE API contract (`docs/API_CONTRACT.md`), custom JWT authentication, and LangGraph.js 5-agent workflow.

---

## 1. Backend Audit: Existing MongoDB & Mongoose Dependencies

### 1.1 Package Dependencies (`backend/package.json`)
- **Database ODM:** `mongoose` (`^8.13.2`)
- No direct `mongodb` driver dependency is listed in `package.json`.

### 1.2 Files Coupling to MongoDB / Mongoose
| Layer | File | MongoDB / Mongoose Usage |
|---|---|---|
| **Config** | `backend/src/config/env.js` | Validates `MONGODB_URI` |
| **Config** | `backend/src/config/db.js` | `mongoose.connect()`, `mongoose.disconnect()`, `mongoose.connection.readyState` in `getDbStatus()` |
| **Bootstrap** | `backend/src/server.js` | Calls `connectDB()` on startup |
| **Health** | `backend/src/routes/health.routes.js` | Calls `getDbStatus()` for `GET /api/health` |
| **Middleware** | `backend/src/middleware/error.middleware.js` | Handles Mongoose `CastError` (400) and duplicate key `11000` (409) |
| **Models** | `backend/src/models/User.model.js` | `users` collection + `toSafeJSON()` |
| **Models** | `backend/src/models/Document.model.js` | `documents` collection with embedded `chunks[]` & text index |
| **Models** | `backend/src/models/ScholarshipKB.model.js` | `scholarship_kb` collection & text index |
| **Models** | `backend/src/models/ResearchSession.model.js` | `research_sessions` collection with embedded `researchPlan`, `citations`, `errors`, `followUps`, `idempotencyKeys` |
| **Models** | `backend/src/models/ResearchReport.model.js` | `research_reports` collection with embedded `scholarships`, `conflictsSection` |
| **Models** | `backend/src/models/AgentTrace.model.js` | `agent_traces` collection with compound indexes |
| **Validators** | `backend/src/validators/document.validator.js` | `objectIdRegex` (`/^[a-fA-F0-9]{24}$/`) on `documentId` |
| **Validators** | `backend/src/validators/research.validator.js` | `objectIdRegex` on `sessionId` and `documentIds[]` |
| **Services** | `backend/src/services/auth.service.js` | `User.findOne`, `User.create`, `User.findById` |
| **Services** | `backend/src/services/document.service.js` | `DocumentModel.create`, `find`, `countDocuments`, `findById`, `deleteOne` |
| **Services** | `backend/src/services/trace.service.js` | `AgentTrace.create` |
| **Services** | `backend/src/services/research.service.js` | `ResearchSession` (`create`, `findById`, `findOneAndUpdate` atomic lock, `find`, `countDocuments`, `findByIdAndUpdate`), `ResearchReport` (`create`, `findById`), `AgentTrace` (`find`, `countDocuments`), `User.findById` |
| **Tools** | `backend/src/tools/docRetrieval.tool.js` | `DocumentModel.find` (scoped by `userId`) + `ScholarshipKB.find` |
| **Tests** | `backend/tests/dbAndModels.test.js` | Tests `connectDB`, `disconnectDB`, `getDbStatus`, and Mongoose `validateSync()` |

### 1.3 LangGraph Agents & Routes Independence
- `backend/src/agents/state.js`, `graph.js`, and all 5 nodes (`planner`, `webResearch`, `docResearch`, `verification`, `report`) have **zero direct Mongoose imports**. They only call `trace.service.js` and `docRetrieval.tool.js`, so the agent architecture remains unchanged.
- `auth.routes.js`, `document.routes.js`, and `research.routes.js` contain no direct DB queries and delegate everything to controllers/services.

---

## 2. API Contract Invariants (Must Remain Unchanged)
Per `docs/API_CONTRACT.md`, the following **must not change**:
1. All 17 endpoint paths, HTTP methods, and status codes (`200`, `201`, `202`, `400`, `401`, `403`, `404`, `409`, `413`, `415`, `429`, `500`).
2. Standard response envelopes (`{ success: true, data }`, paginated `{ items, pagination }`, and `{ success: false, error: { code, message, details } }`).
3. Custom JWT authentication (`Authorization: Bearer <token>`, `HS256`, `24h` expiry, `bcrypt` password hashing) and single-use SSE stream tickets.
4. Ownership semantics: `403 FORBIDDEN` when accessing another user's resource; `404 NOT_FOUND` when the resource ID does not exist.
5. `id` field format in JSON responses remains a string (changing from 24-hex ObjectId string to UUID v4 string; validators update from `objectIdRegex` to `z.string().uuid()`).

---

## 3. Proposed PostgreSQL Schema (Supabase)

Use `pgcrypto` (`gen_random_uuid()`) for UUID primary keys and `TIMESTAMPTZ` for all timestamps.

### 3.1 `users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_users_email_lower ON users (LOWER(email));
```

### 3.2 `documents` & `document_chunks`
Splitting `chunks[]` into `document_chunks` enables PostgreSQL full-text search (`TSVECTOR` + GIN index) while keeping `documents` lightweight for `GET /documents`.

```sql
CREATE TABLE documents (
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

CREATE INDEX idx_documents_user_created ON documents (user_id, created_at DESC);

CREATE TABLE document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  text TEXT NOT NULL,
  keywords TEXT[] NOT NULL DEFAULT '{}',
  tsv TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', text)) STORED
);

CREATE INDEX idx_doc_chunks_doc_idx ON document_chunks (document_id, chunk_index);
CREATE INDEX idx_doc_chunks_user ON document_chunks (user_id);
CREATE INDEX idx_doc_chunks_tsv ON document_chunks USING GIN (tsv);
```

### 3.3 `scholarship_kb`
```sql
CREATE TABLE scholarship_kb (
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
    to_tsvector('english', coalesce(name,'') || ' ' || coalesce(provider,'') || ' ' || coalesce(country,'') || ' ' || coalesce(eligibility_summary,''))
  ) STORED
);

CREATE INDEX idx_scholarship_kb_tsv ON scholarship_kb USING GIN (tsv);
```

### 3.4 `research_sessions`
```sql
CREATE TABLE research_sessions (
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

CREATE INDEX idx_sessions_user_created ON research_sessions (user_id, created_at DESC);
CREATE INDEX idx_sessions_user_status ON research_sessions (user_id, status, created_at DESC);
```

### 3.5 `research_reports`
```sql
CREATE TABLE research_reports (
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

CREATE INDEX idx_reports_session ON research_reports (session_id, created_at DESC);
CREATE INDEX idx_reports_user ON research_reports (user_id);

ALTER TABLE research_sessions
  ADD CONSTRAINT fk_sessions_report
  FOREIGN KEY (report_id) REFERENCES research_reports(id) ON DELETE SET NULL;
```

### 3.6 `agent_traces`
```sql
CREATE TABLE agent_traces (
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

CREATE INDEX idx_traces_user_session_ts ON agent_traces (user_id, session_id, timestamp ASC);
CREATE INDEX idx_traces_session_run_ts ON agent_traces (session_id, run_id, timestamp ASC);
```

---

## 4. Private Supabase Storage Integration

- **Bucket:** `scholarship-documents` (configured as **Private**; public URLs disabled).
- **Object Path Convention:** `{userId}/{documentId}/{sanitizedFilename}`
- **Upload Flow (`POST /api/documents`):**
  1. Multer buffers file in memory (max 5 MB), validates MIME + magic bytes, extracts text, and builds chunks.
  2. Backend uploads the raw buffer to Supabase Storage using `@supabase/supabase-js` with `SUPABASE_SERVICE_ROLE_KEY`.
  3. Backend inserts `documents` and `document_chunks` inside a PostgreSQL transaction. If DB insert fails, the uploaded Storage object is deleted (compensating rollback).
- **Deletion Flow (`DELETE /api/documents/:documentId`):**
  1. Verify ownership (`user_id === req.user.id`, else `403`).
  2. Delete DB row (`CASCADE` removes `document_chunks`), then remove the object from Supabase Storage.

---

## 5. Secure Backend Connection, RLS & Authorization

### 5.1 Recommended Backend Connection Approach
- **PostgreSQL Queries:** Use `pg` (`Pool` via `DATABASE_URL` pointing to Supabase's **Transaction Pooler** or direct SSL Postgres URI) for:
  - Explicit SQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`)
  - Atomic state locking (`UPDATE research_sessions SET status='RUNNING', active_run_id=$1, run_started_at=NOW() WHERE id=$2 AND user_id=$3 AND status='PLAN_APPROVED' RETURNING *`)
  - Accurate `GET /api/health` check (`SELECT 1` with short timeout; reports `disconnected` if pool fails).
- **Supabase Storage:** Use `@supabase/supabase-js` initialized **strictly on the backend** with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (`auth: { persistSession: false }`).

### 5.2 RLS & Ownership Enforcement
- **Keep Existing JWT Auth:** Express `requireAuth` continues verifying `Authorization: Bearer <token>` and populating `req.user.id`.
- **Database RLS Defense-in-Depth:** Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` on all 7 tables with **no public `anon` policies**. Direct PostgREST/anon access is blocked by default; only the backend service role / `pg` connection accesses data.
- **Application Ownership Checks:** Preserve the exact `404 NOT_FOUND` vs `403 FORBIDDEN` distinction required by `docs/API_CONTRACT.md` by fetching by `id` first and checking `row.user_id === req.user.id` in services (`auth`, `documents`, `research`, `traces`), while scoping `docRetrievalTool` queries with `WHERE user_id = $1`.

---

## 6. Existing Data Export / Migration
- The backend foundation was just initialized with no production user records yet.
- If any development/seeded records exist in MongoDB Atlas (`users`, `scholarship_kb`, `documents`, `research_sessions`), a one-time idempotent script (`backend/scripts/migrateMongoToPostgres.js`) can export documents, generate UUID mappings (`mongoId -> uuid`), and insert in dependency order: `users` → `documents` + `document_chunks` → `scholarship_kb` → `research_sessions` → `research_reports` → `agent_traces`.

---

## 7. Required Environment Variables (`backend/.env`)
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Supabase PostgreSQL connection string (SSL enabled) |
| `SUPABASE_URL` | Supabase project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend-only service key for private Storage (never exposed to frontend) |
| `SUPABASE_STORAGE_BUCKET` | Private bucket name (default: `scholarship-documents`) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Existing JWT signing config (unchanged) |
| `GEMINI_API_KEY`, `TAVILY_API_KEY` | Existing AI & search keys (unchanged) |

*(Keep `MONGODB_URI` optional during transition until MongoDB dependencies are retired in a later cleanup.)*

---

## 8. Migration Risks & Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| **ObjectId → UUID Validator Mismatch** | `400 VALIDATION_ERROR` on all `:sessionId` / `:documentId` routes | Update `document.validator.js` and `research.validator.js` from 24-hex regex to `z.string().uuid()` atomically with DB cutover. |
| **PostgreSQL Error Code Mapping** | Duplicate email returns 500 instead of 409 | Map PG `23505` → `409 EMAIL_ALREADY_EXISTS` and PG `22P02` → `400 VALIDATION_ERROR` in `error.middleware.js`. |
| **Atomic Execution Lock Race** | Concurrent `/execute` calls start duplicate runs | Use `UPDATE ... WHERE id=$1 AND user_id=$2 AND status='PLAN_APPROVED' RETURNING *` and verify `rowCount === 1`. |
| **Storage vs DB Partial Write** | Orphaned files in Supabase Storage if DB insert fails | Wrap DB insert in transaction and delete Storage object in `catch` block. |
| **SSL / Pooler Connection Issues** | Startup crash if Supabase is unreachable | Configure `pg.Pool` with `ssl: { rejectUnauthorized: false }` (or CA cert) and catch startup errors gracefully in `connectDB()`. |

---

## 9. Recommended Implementation Order & Testing Steps

1. **Phase 1 — Supabase Setup & SQL Schema:** Create Supabase project, run `001_init.sql` in SQL Editor, enable RLS on all tables, and create private bucket `scholarship-documents`.
2. **Phase 2 — Backend DB & Storage Clients:** Install `pg` and `@supabase/supabase-js`; add `src/config/supabase.js` and update `src/config/db.js` (`pg.Pool` + `SELECT 1` in `getDbStatus()`).
3. **Phase 3 — Error Middleware & UUID Validators:** Update `error.middleware.js` (`23505`, `22P02`) and `document.validator.js` / `research.validator.js` (`z.string().uuid()`).
4. **Phase 4 — Services & Tools Migration:** Migrate `auth.service.js`, `document.service.js` (+ Storage upload/delete), `trace.service.js`, `docRetrieval.tool.js` (SQL `TSVECTOR` + `scholarship_kb`), and `research.service.js` (atomic `UPDATE` locks + stale watchdog).
5. **Phase 5 — Verification & Testing:**
   - Verify `GET /api/health` reports `db: "connected"` with valid `DATABASE_URL` and `db: "disconnected"` when unconfigured.
   - Run auth tests (`register`, duplicate email `409`, `login`, `/me`).
   - Run document upload (`<= 5 MB`, magic-byte check, Storage object created, `403` on non-owner delete).
   - Run full research flow (`plan` → `patch` → `approve` → `execute` → SSE traces → `report` → `followup`) and verify zero changes needed in `frontend/`.
