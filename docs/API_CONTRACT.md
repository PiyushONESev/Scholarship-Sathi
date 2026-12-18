# ScholarshipSaathi — API Contract

> **Base URL (Local Dev):** `http://localhost:5000/api`  
> **Path Convention:** All endpoint paths in this document (e.g., `/health`, `/auth/login`, `/documents`, `/research/plan`) are **relative to the base URL** `http://localhost:5000/api`. For example, `GET /health` resolves to `http://localhost:5000/api/health`.  
> **Content-Type:** `application/json` (except `POST /documents` which uses `multipart/form-data`)  
> **Authentication:** Bearer JWT (`Authorization: Bearer <token>`) on all protected routes.

---

## 1. Cross-Cutting API Rules

### 1.1 Ownership & Authorization
- Every user-owned resource (`Document`, `ResearchSession`, `AgentTrace`, and generated `Report`) stores an owner `userId`.
- Authenticated users may **only** read, modify, execute, stream, or delete resources where `resource.userId === req.user.id`.
- Attempting to access or mutate another user's resource returns **`403 Forbidden`** (`FORBIDDEN`).
- Non-existent resource IDs (or malformed ObjectIds after validation) return **`404 Not Found`** (`NOT_FOUND`) or **`400 Bad Request`** (`VALIDATION_ERROR`).

### 1.2 Request Validation & Rate Limiting
- **Validation:** All route parameters, query parameters, and JSON request bodies are validated with **Zod** before reaching controllers. Invalid inputs return **`400 Bad Request`** with `VALIDATION_ERROR` and field-level `details`.
- **Rate Limiting:** Endpoints are protected by Express rate limiters returning standard headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`). Exceeding limits returns **`429 Too Many Requests`** (`RATE_LIMITED`).
  - General API routes: `100 requests / 15 min` per IP.
  - Auth routes (`/auth/login`, `/auth/register`): `15 requests / 15 min` per IP.
  - AI execution & upload routes (`/research/plan`, `/research/:sessionId/execute`, `/research/:sessionId/followup`, `/documents`): `20 requests / 15 min` per authenticated user.

### 1.3 Standard Response & Error Format

#### Success Envelope
```json
{
  "success": true,
  "data": { }
}
```

#### Paginated List Envelope
```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 42,
      "totalPages": 3,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

#### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error summary",
    "details": [
      { "path": "question", "message": "Question must be at least 10 characters" }
    ]
  }
}
```

### 1.4 Consistent HTTP Status Codes
| HTTP Status | Error Code | When Used |
|---|---|---|
| `200 OK` | — | Successful read, update, or delete |
| `201 Created` | — | Resource created (`/auth/register`, `/documents`, `/research/plan`) |
| `202 Accepted` | — | Async multi-agent run accepted (`/execute`, `/followup`) |
| `400 Bad Request` | `VALIDATION_ERROR` | Zod validation failure, invalid ID format, or malformed JSON |
| `401 Unauthorized` | `UNAUTHORIZED` | Missing, expired, or invalid JWT / stream ticket |
| `403 Forbidden` | `FORBIDDEN` | Authenticated user does not own the requested resource |
| `404 Not Found` | `NOT_FOUND` | Resource does not exist |
| `409 Conflict` | `EMAIL_ALREADY_EXISTS` / `INVALID_STATE_TRANSITION` / `PLAN_NOT_APPROVED` / `RUN_ALREADY_IN_PROGRESS` | Duplicate email on register, invalid session state transition, unapproved plan, or duplicate concurrent execution |
| `413 Payload Too Large` | `FILE_TOO_LARGE` | Uploaded file exceeds 5 MB |
| `415 Unsupported Media Type` | `UNSUPPORTED_FILE_TYPE` | File extension, MIME type, or content signature is not allowed |
| `429 Too Many Requests` | `RATE_LIMITED` | Rate limit exceeded |
| `502 Bad Gateway` | `EXTERNAL_API_ERROR` | Upstream Gemini or Web Search provider failure |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Unexpected server failure |

---

## 2. Health Check

### `GET /health`
- **Auth:** Public
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "db": "connected",
    "timestamp": "2026-12-18T05:00:00.000Z"
  }
}
```

---

## 3. Authentication (`/auth`)

### 3.1 Password, Duplicate-Email & JWT Rules
- **Password Policy:** Minimum `8` characters, maximum `128` characters, must contain at least one letter and one number. Passwords are hashed with `bcrypt` (cost factor `>= 10`); `passwordHash` is never serialized in any API response.
- **Duplicate Email Handling:** Emails are trimmed and normalized to lowercase. Registering an email that already exists returns **`409 Conflict`** (`EMAIL_ALREADY_EXISTS`).
- **Login Failure Handling:** Invalid email or password on `POST /auth/login` returns **`401 Unauthorized`** (`INVALID_CREDENTIALS`) with a generic message (`"Invalid email or password"`) to prevent account enumeration.
- **JWT Rules:** Access tokens are signed with `HS256` using backend `JWT_SECRET`, expire in **`24h`** (`JWT_EXPIRES_IN`), and carry minimal claims (`{ sub: userId, email }`). Expired or invalid tokens return **`401 Unauthorized`** (`TOKEN_EXPIRED` / `UNAUTHORIZED`).

### `POST /auth/register`
- **Auth:** Public
- **Request Body:**
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "StrongPassword123",
  "profile": {
    "educationLevel": "Undergraduate",
    "country": "India",
    "fieldOfStudy": "Computer Science",
    "gpaOrPercentage": "8.7 CGPA",
    "targetYear": 2027
  }
}
```
- **Response `201`:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "6762...",
      "name": "Aarav Sharma",
      "email": "aarav@example.com",
      "profile": {
        "educationLevel": "Undergraduate",
        "country": "India",
        "fieldOfStudy": "Computer Science",
        "gpaOrPercentage": "8.7 CGPA",
        "targetYear": 2027
      }
    }
  }
}
```

### `POST /auth/login`
- **Auth:** Public
- **Request Body:**
```json
{
  "email": "aarav@example.com",
  "password": "StrongPassword123"
}
```
- **Response `200`:** Same shape as `/auth/register` (`token` + `user`).

### `GET /auth/me`
- **Auth:** Required (`401 UNAUTHORIZED` if missing, invalid, or expired)
- **Response `200`:** `{ "success": true, "data": { "user": { ... } } }`

---

## 4. Documents (`/documents`)

### 4.1 Strict Document Upload Validation Rules
All uploads to `POST /documents` must pass **all** of the following checks before text extraction or storage:
1. **Maximum File Size:** `5 MB` (`5,242,880` bytes). Files exceeding this limit are rejected with `413 FILE_TOO_LARGE`.
2. **Allowed Formats:** Only **PDF** (`.pdf`), **Plain Text** (`.txt`), and **Markdown** (`.md`).
3. **MIME Type & Content Inspection (Magic Bytes + Payload Check):**
   - **PDF:** Extension `.pdf`, declared MIME `application/pdf`, and actual file header must begin with `%PDF-` magic bytes. Encrypted/password-protected PDFs or PDFs with zero extractable text (e.g., scanned images) are rejected with `400 VALIDATION_ERROR`.
   - **TXT / Markdown:** Extension `.txt` or `.md`, declared MIME `text/plain` or `text/markdown`, and actual buffer must be valid UTF-8 without null bytes (`\0`) or executable/binary signatures (e.g., `MZ`, `\x7fELF`, `PK`).
   - **Unsafe / Disallowed Files:** Executables, archives, scripts (`.js`, `.sh`, `.exe`, `.html`, `.svg`), or mismatched MIME/magic-byte files are rejected with `415 UNSUPPORTED_FILE_TYPE`.

### `POST /documents`
Upload a document for the **Document Research Agent**.
- **Auth:** Required
- **Content-Type:** `multipart/form-data`
- **Form Field:** `file` (max 5 MB; `.pdf`, `.txt`, `.md`)
- **Response `201`:**
```json
{
  "success": true,
  "data": {
    "document": {
      "id": "6763...",
      "filename": "tata-scholarship-2027.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 184220,
      "chunkCount": 14,
      "createdAt": "2026-12-18T05:10:00.000Z"
    }
  }
}
```

### `GET /documents`
List documents owned by the authenticated user (paginated).
- **Auth:** Required
- **Query Params:** `page` (default `1`, min `1`), `limit` (default `20`, min `1`, max `50`)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "6763...",
        "filename": "tata-scholarship-2027.pdf",
        "mimeType": "application/pdf",
        "sizeBytes": 184220,
        "chunkCount": 14,
        "createdAt": "2026-12-18T05:10:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 1,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

### `DELETE /documents/:documentId`
- **Auth:** Required (owner only)
- **Response `200`:** `{ "success": true, "data": { "deletedId": "6763..." } }`

---

## 5. Research Workflow (`/research`)

### 5.1 Session Statuses & Valid Transitions
| Status | Meaning | Allowed Next Transitions |
|---|---|---|
| `PLAN_READY` | Planner generated an initial or edited plan; **not yet approved** | `PLAN_APPROVED` (via `PATCH /plan` with `approve: true` or `POST /approve`), `PLAN_READY` (plan edited) |
| `PLAN_APPROVED` | User reviewed and explicitly approved the plan | `RUNNING` (via `POST /execute`), `PLAN_READY` (if user edits the plan again) |
| `RUNNING` | Multi-agent pipeline is actively executing (`activeRunId != null`) | `COMPLETED`, `PARTIAL_FAILURE`, `FAILED` |
| `COMPLETED` | All agents succeeded and report is ready | `RUNNING` (via `POST /followup`) |
| `PARTIAL_FAILURE` | At least one research branch succeeded, but another failed/timed out; partial report saved | `RUNNING` (via `POST /followup`) |
| `FAILED` | Critical failure prevented report generation | — (terminal; start a new session) |

- Calling `POST /research/:sessionId/execute` when status is `PLAN_READY` returns **`409 Conflict`** (`PLAN_NOT_APPROVED`).
- Calling `POST /research/:sessionId/execute` or `POST /research/:sessionId/followup` when status is `RUNNING` returns **`409 Conflict`** (`RUN_ALREADY_IN_PROGRESS`).

### 5.2 Long-Running Job Tracking, Duplicate Prevention & Stuck-Run Recovery
- Every execution (`/execute` or `/followup`) generates a unique `runId` (e.g., `run_<uuid>`), atomically sets `status = "RUNNING"`, `activeRunId = runId`, and `runStartedAt = now()` in MongoDB (`findOneAndUpdate` with status precondition), and returns `202 Accepted` with `{ sessionId, runId, status: "RUNNING" }`.
- Because the state transition is atomic, concurrent or double-clicked `/execute` requests cannot launch duplicate agent runs; the second request receives `409 RUN_ALREADY_IN_PROGRESS`.
- Clients may optionally send an `Idempotency-Key` header on `/execute` and `/followup` to safely retry network drops without starting a second run.
- **Stuck-Run Prevention & Recovery:**
  - Every background execution runs inside a `try / catch / finally` block with a hard `120s` execution timeout (`AbortController`). On any unhandled error or timeout, `finally` guarantees `status` transitions to `PARTIAL_FAILURE` or `FAILED` and `activeRunId` is cleared (`null`).
  - **Stale Watchdog:** If a server crash leaves a session in `RUNNING` with `now() - runStartedAt > 180s`, `GET /research/:sessionId` or `POST /execute` automatically reconciles it to `FAILED` (`EXECUTION_TIMEOUT`), clears `activeRunId`, and appends a recovery trace so a session can never remain permanently stuck.
- Clients track progress in real time via `GET /research/:sessionId/stream` (SSE) or by polling `GET /research/:sessionId/traces?runId=<runId>` and `GET /research/:sessionId`.

### 5.3 Document Ownership, Partial Failure & Citation Integrity Guarantees
- **Document Ownership Enforcement:** Whenever `documentIds` are provided in `POST /research/plan` or `POST /research/:sessionId/execute`, the backend validates that every ID exists (`404 NOT_FOUND`) and belongs to `req.user.id` (`403 FORBIDDEN`) before starting any agent. All `DocumentResearch` queries are strictly scoped by `{ userId: req.user.id }`.
- **Partial Failure Behavior:** If `WebResearch` succeeds but `DocumentResearch` fails (or vice versa), the pipeline **does not discard** successful results. Successful findings are preserved and passed to `Verification` and `Report`, the failed agent/tool error is recorded in `AgentTrace` and `session.errors[]`, session status is set to `PARTIAL_FAILURE`, and the report explicitly lists the unavailable source branch under `unansweredQuestions` and `warnings`.
- **Strict Citation Grounding:** Every citation in `report.citations` must link directly to an actual retrieved source (`url` + `snippet` + `retrievedAt` from `webSearchTool`, or `documentId` + `chunkIndex` + `excerpt` from `docRetrievalTool`). Agents must **never** fabricate URLs, publication dates, scholarship amounts, deadlines, or citations. Before saving `report`, a programmatic validator strips any `[Sx]` reference whose `sourceId` is not present in the session's retrieved `citations[]`.

---

### `POST /research/plan`
**Phase 1:** Creates a `ResearchSession` in `PLAN_READY` status and runs the **Research Planner Agent**.
- **Auth:** Required
- **Request Body:**
```json
{
  "question": "Which merit-based scholarships can an Indian Computer Science undergrad apply to for a Masters in Germany in 2027?",
  "documentIds": ["6763..."],
  "profileOverride": {
    "educationLevel": "Masters",
    "country": "India",
    "fieldOfStudy": "Computer Science"
  }
}
```
- **Response `201`:**
```json
{
  "success": true,
  "data": {
    "session": {
      "id": "6764...",
      "title": "MS Computer Science Scholarships in Germany (2027)",
      "status": "PLAN_READY",
      "planApproved": false,
      "documentIds": ["6763..."],
      "originalQuestion": "Which merit-based scholarships...",
      "researchPlan": {
        "objective": "Identify and verify 2027 Masters scholarships in Germany for Indian CS students.",
        "subQuestions": [
          {
            "id": "sq-1",
            "question": "What are the eligibility criteria and deadlines for DAAD Scholarships for Indian CS Masters applicants?",
            "sourceTargets": ["web", "documents"],
            "searchQueries": ["DAAD scholarship Masters Germany Indian students 2027"],
            "enabled": true
          }
        ]
      },
      "createdAt": "2026-12-18T05:15:00.000Z"
    }
  }
}
```

### `PATCH /research/:sessionId/plan`
Edits the research plan (sub-questions, queries, targets, enabled flags). Editing resets `planApproved` to `false` (`PLAN_READY`) unless `approve: true` is explicitly passed in the same request.
- **Auth:** Required (owner only; allowed only in `PLAN_READY` or `PLAN_APPROVED` — returns `409 INVALID_STATE_TRANSITION` otherwise)
- **Request Body:**
```json
{
  "objective": "Updated objective",
  "subQuestions": [
    {
      "id": "sq-1",
      "question": "Updated sub-question text...",
      "sourceTargets": ["web", "documents"],
      "searchQueries": ["DAAD EPOS computer science 2027"],
      "enabled": true
    }
  ],
  "approve": false
}
```
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "status": "PLAN_READY",
    "planApproved": false,
    "approvedAt": null,
    "researchPlan": { }
  }
}
```
*(If `approve: true` is sent, `status` becomes `"PLAN_APPROVED"`, `planApproved: true`, and `approvedAt` is populated.)*

### `POST /research/:sessionId/approve`
Explicitly marks the user-reviewed research plan as approved (`PLAN_READY` → `PLAN_APPROVED`; idempotent if already `PLAN_APPROVED`; returns `409 INVALID_STATE_TRANSITION` if in `RUNNING`, `COMPLETED`, `PARTIAL_FAILURE`, or `FAILED`).
- **Auth:** Required (owner only)
- **Request Body:** `{}` (or `{ "approved": true }`)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "sessionId": "6764...",
    "status": "PLAN_APPROVED",
    "planApproved": true,
    "approvedAt": "2026-12-18T05:15:45.000Z"
  }
}
```

### `POST /research/:sessionId/execute`
**Phase 2:** Starts the multi-agent pipeline (`WebResearch` + `DocumentResearch` → `Verification` → `Report`). **Requires** session status to be `PLAN_APPROVED`.
- **Auth:** Required (owner only)
- **Headers (Optional):** `Idempotency-Key: <uuid>`
- **Request Body (Optional):**
```json
{
  "documentIds": ["6763..."]
}
```
- **Response `202`:**
```json
{
  "success": true,
  "data": {
    "sessionId": "6764...",
    "runId": "run-1734500000",
    "status": "RUNNING"
  }
}
```

### `GET /research/:sessionId`
Fetches full session details: plan, status, structured report, grounded citations, conflicts, errors/warnings, and follow-ups.
- **Auth:** Required (owner only)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "session": {
      "id": "6764...",
      "title": "MS Computer Science Scholarships in Germany (2027)",
      "status": "COMPLETED",
      "planApproved": true,
      "activeRunId": null,
      "originalQuestion": "...",
      "researchPlan": { },
      "report": {
        "title": "...",
        "executiveSummary": "...",
        "scholarships": [
          {
            "name": "DAAD Study Scholarships",
            "awardSummary": "Monthly stipend of ~934 EUR",
            "deadline": "October 2026 (for 2027 intake)",
            "eligibilityAssessment": {
              "status": "likely_eligible",
              "notes": "Requires Bachelor's degree; verify 6-year graduation rule."
            },
            "confidence": "high",
            "citations": ["S1", "S3"]
          }
        ],
        "conflictsSection": [
          {
            "conflictId": "c-1",
            "scholarshipName": "Example Foundation Grant",
            "field": "deadline",
            "description": "Internal KB lists Nov 15 while official web page lists Dec 1.",
            "positions": [
              { "value": "Nov 15", "sourceId": "S2", "sourceLabel": "Internal KB" },
              { "value": "Dec 1", "sourceId": "S4", "sourceLabel": "Official Website" }
            ],
            "resolutionNote": "Verify directly on official portal before applying."
          }
        ],
        "unansweredQuestions": [
          "Exact 2027 income ceiling for need-based top-up was not published yet."
        ],
        "warnings": [],
        "disclaimer": "ScholarshipSaathi provides research assistance only and does not guarantee eligibility or scholarship award. Always verify details on official provider portals."
      },
      "citations": [
        {
          "sourceId": "S1",
          "sourceType": "web",
          "title": "DAAD Scholarships Database",
          "url": "https://www.daad.de/...",
          "snippet": "...",
          "retrievedAt": "2026-12-18T05:16:00.000Z"
        },
        {
          "sourceId": "S2",
          "sourceType": "internal_kb",
          "title": "Curated Scholarship KB: Example Grant",
          "documentId": "kb-102",
          "chunkIndex": 0,
          "snippet": "...",
          "retrievedAt": "2026-12-18T05:16:01.000Z"
        }
      ],
      "errors": [
        {
          "agent": "DocumentResearch",
          "message": "Document retrieval timed out",
          "recoverable": true,
          "timestamp": "2026-12-18T05:16:05.000Z"
        }
      ],
      "followUps": [
        {
          "id": "fu-1",
          "runId": "run-1734500500",
          "question": "Do any of those scholarships waive the APS certificate fee?",
          "answerSummary": "...",
          "citations": ["S1"],
          "createdAt": "2026-12-18T05:20:00.000Z"
        }
      ]
    }
  }
}
```

### `GET /research`
Lists research sessions owned by the authenticated user (paginated, summary fields only).
- **Auth:** Required
- **Query Params:** `page` (default `1`), `limit` (default `20`, max `50`), `status` (optional filter)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "6764...",
        "title": "MS Computer Science Scholarships in Germany (2027)",
        "status": "COMPLETED",
        "createdAt": "2026-12-18T05:15:00.000Z",
        "updatedAt": "2026-12-18T05:16:30.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 1,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

### `POST /research/:sessionId/followup`
Asks a follow-up question on a `COMPLETED` or `PARTIAL_FAILURE` session (returns `409 INVALID_STATE_TRANSITION` or `409 RUN_ALREADY_IN_PROGRESS` otherwise).
- **Auth:** Required (owner only)
- **Headers (Optional):** `Idempotency-Key: <uuid>`
- **Request Body:**
```json
{
  "question": "Do any of those scholarships waive the APS certificate fee or require IELTS?"
}
```
- **Response `202`:**
```json
{
  "success": true,
  "data": {
    "sessionId": "6764...",
    "runId": "run-1734500500",
    "status": "RUNNING"
  }
}
```

---

## 6. Agent Execution Traces & Secure SSE Streaming (`/research/:sessionId/traces` & `/stream`)

### 6.1 Trace Sanitization & Redaction Rules
- `AgentTrace` records (`toolInput`, `toolOutputSummary`, `errorMessage`) **must never** contain secrets (`GEMINI_API_KEY`, search API keys, `JWT_SECRET`, `MONGODB_URI`), user credentials (`password`, `passwordHash`, `Authorization` headers), or full raw uploaded document contents.
- `toolOutputSummary` stores only structured metadata (e.g., `resultCount`, `topTitles`, and short excerpts `<= 200` chars). Error messages are sanitized to strip request headers, query strings with API keys, and stack traces before persisting or streaming.

### `GET /research/:sessionId/traces`
Returns persisted `AgentTrace` events for the session ordered chronologically (paginated).
- **Auth:** Required (owner only)
- **Query Params:** `page` (default `1`), `limit` (default `50`, max `100`), `runId` (optional filter)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "tr-1",
        "runId": "run-1734500000",
        "agentName": "WebResearch",
        "eventType": "TOOL_CALLED",
        "status": "running",
        "toolName": "web_search",
        "toolInput": { "query": "DAAD scholarship Masters Germany Indian students 2027" },
        "toolOutputSummary": null,
        "errorMessage": null,
        "durationMs": null,
        "timestamp": "2026-12-18T05:16:02.000Z"
      },
      {
        "id": "tr-2",
        "runId": "run-1734500000",
        "agentName": "WebResearch",
        "eventType": "TOOL_RESULT",
        "status": "success",
        "toolName": "web_search",
        "toolInput": { "query": "DAAD scholarship Masters Germany Indian students 2027" },
        "toolOutputSummary": { "resultCount": 4, "topTitles": ["DAAD Scholarships..."] },
        "errorMessage": null,
        "durationMs": 840,
        "timestamp": "2026-12-18T05:16:03.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "totalItems": 2,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

### `GET /research/:sessionId/stream` (SSE)
Server-Sent Events endpoint streaming live trace updates and final completion status.
- **Auth (No JWT in URL):**
  - **Preferred:** Connect using `fetch` (e.g., `@microsoft/fetch-event-source` or `fetch` + `ReadableStream`) sending the standard `Authorization: Bearer <token>` header.
  - **Fallback (if native `EventSource` is required):** Request a short-lived, single-use opaque ticket via `POST /research/:sessionId/stream-ticket` and pass `?ticket=<opaque-ticket>`. **Long-lived JWTs must never be passed in URL query parameters.**
- **Authorization & Ticket Verification:**
  - Verify `session.userId === req.user.id` (`403 FORBIDDEN` otherwise).
  - If `?ticket=` is used, hash the ticket (`SHA-256`) and atomically consume it (`findOneAndDelete` / single-use map pop), verifying `expiresAt > now()`, `ticket.userId === session.userId`, and `ticket.sessionId === req.params.sessionId` (`401 UNAUTHORIZED` if missing, expired, or already used).
- **SSE Headers & Heartbeat:** `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`, `X-Accel-Buffering: no`, with `: ping\n\n` every `15s`.
- **SSE Events:**
  - `event: trace` → payload is a sanitized `AgentTrace` object
  - `event: status` → `{ "status": "COMPLETED" | "PARTIAL_FAILURE" | "FAILED", "runId": "..." }`

### `POST /research/:sessionId/stream-ticket` (Optional `EventSource` Fallback)
Issues a single-use, 30-second TTL opaque random ticket (`256-bit` hex, stored hashed server-side) scoped to `userId` and `sessionId` for SSE connection without exposing the JWT in logs or browser history.
- **Auth:** Required (`Authorization: Bearer <token>`, owner only)
- **Response `201`:**
```json
{
  "success": true,
  "data": {
    "ticket": "st_9f8a7b6c5d4e...",
    "expiresInSeconds": 30
  }
}
```
