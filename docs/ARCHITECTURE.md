# ScholarshipSaathi — System Architecture & Engineering Blueprint

> **Hackathon Theme:** Theme 4 – Research & Knowledge Agents  
> **Team:** 2 Developers (Parallel Frontend & Backend tracks via GitHub)  
> **Target Timeline:** 20-Hour Hackathon MVP

---

## 1. Executive Summary

**ScholarshipSaathi** is an AI-powered multi-agent research assistant that helps students discover, investigate, compare, and understand scholarship opportunities. Rather than acting as a generic chatbot or an auto-apply bot, it runs an explicit, observable, human-in-the-loop research pipeline:

1. **Plan:** Breaks a student's natural-language question into an **editable research plan** of sub-questions.
2. **Investigate (Multi-Source):** Queries **external web sources** and **internal/uploaded documents** in parallel.
3. **Verify:** Cross-checks eligibility criteria, flags conflicting or uncertain data (e.g., mismatched deadlines or award amounts), and validates citations.
4. **Synthesize:** Produces a **structured research report** with verifiable citations, explicit uncertainties, and unanswered questions—while supporting **follow-up questions** and displaying **live agent execution traces**.

### Core Guardrails
- **No Hallucinated Facts:** Every scholarship claim must map to a retrieved source (`url` or `documentId`). Unbacked claims are dropped or marked unverified.
- **No Eligibility Guarantees:** The system explains eligibility criteria and highlights potential gaps/uncertainties; it never guarantees acceptance or eligibility.
- **No Auto-Submission:** ScholarshipSaathi is strictly a research and knowledge assistant; it never submits applications on a student's behalf.
- **Backend-Only Secrets:** `GEMINI_API_KEY`, search API keys, `JWT_SECRET`, and `MONGODB_URI` remain strictly on the backend.

---

## 2. Proposed Folder Structure

A clean monorepo layout that lets two developers work independently with minimal merge conflicts:

```text
ScholarshipSathi/
├── docs/
│   ├── ARCHITECTURE.md              # System design, LangGraph state, DB schema, MVP scope
│   └── API_CONTRACT.md              # REST + SSE API contract & Zod/JSON schemas
├── backend/
│   ├── package.json
│   ├── .env.example                 # Template for backend environment variables
│   ├── src/
│   │   ├── server.js                # Entry point: DB connect + Express listen
│   │   ├── app.js                   # Express app, CORS, JSON parser, routes, error handler
│   │   ├── config/
│   │   │   ├── env.js               # Zod-validated environment configuration
│   │   │   └── db.js                # MongoDB Atlas connection via Mongoose
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js    # JWT verification -> req.user
│   │   │   ├── validate.middleware.js# Zod request body/query/params validator
│   │   │   └── error.middleware.js  # Centralized error formatter
│   │   ├── models/                  # Mongoose schemas
│   │   │   ├── User.model.js
│   │   │   ├── ResearchSession.model.js
│   │   │   ├── Document.model.js
│   │   │   ├── ScholarshipKB.model.js
│   │   │   └── AgentTrace.model.js
│   │   ├── validators/              # Shared Zod schemas for API & agent I/O
│   │   │   ├── auth.validator.js
│   │   │   ├── research.validator.js
│   │   │   └── document.validator.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── research.routes.js
│   │   │   ├── document.routes.js
│   │   │   └── health.routes.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── research.controller.js
│   │   │   └── document.controller.js
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── research.service.js  # Orchestrates sessions, plan edits, follow-ups
│   │   │   ├── document.service.js  # PDF/text parsing, chunking, persistence
│   │   │   ├── trace.service.js     # Persists & emits live SSE trace events
│   │   │   └── llm.service.js       # Gemini client wrapper + structured output helper
│   │   ├── agents/                  # LangGraph.js multi-agent system
│   │   │   ├── state.js             # LangGraph Annotation / StateGraph schema
│   │   │   ├── graph.js             # Compiled StateGraph (plan -> research -> verify -> report)
│   │   │   ├── nodes/
│   │   │   │   ├── planner.node.js
│   │   │   │   ├── webResearch.node.js
│   │   │   │   ├── docResearch.node.js
│   │   │   │   ├── verification.node.js
│   │   │   │   └── report.node.js
│   │   │   └── prompts/             # Versioned system prompts per agent
│   │   ├── tools/                   # Deterministic tool interfaces
│   │   │   ├── webSearch.tool.js    # Modular web search facade (selects active provider)
│   │   │   ├── docRetrieval.tool.js # Internal KB + uploaded document search
│   │   │   └── providers/
│   │   │       ├── tavilySearch.provider.js # Tavily Search API adapter (TAVILY_API_KEY)
│   │   │       └── mockSearch.provider.js   # Dev-only clearly labelled mock adapter
│   │   └── seeds/
│   │       └── scholarships.seed.js # Curated initial ScholarshipKB seed script
│   └── tests/                       # Unit & integration tests (tools, validators, graph)
└── frontend/
    ├── package.json
    ├── .env.example                 # VITE_API_BASE_URL only
    ├── index.html
    ├── tailwind.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx                  # React Router routes + AuthProvider
        ├── api/                     # Typed fetch wrappers matching API_CONTRACT.md
        │   ├── client.js            # Base fetch with JWT header & error normalization
        │   ├── auth.api.js
        │   ├── research.api.js
        │   └── document.api.js
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── DashboardPage.jsx    # Past sessions, quick start, upload docs
        │   └── ResearchWorkspacePage.jsx # Main split-pane research & trace UI
        ├── components/
        │   ├── layout/
        │   │   └── Navbar.jsx
        │   ├── research/
        │   │   ├── QuestionInput.jsx
        │   │   ├── ResearchPlanEditor.jsx  # Edit/add/remove sub-questions & approve
        │   │   ├── ReportViewer.jsx        # Structured report + inline citations
        │   │   ├── ConflictsPanel.jsx      # Highlighted conflicting/uncertain info
        │   │   ├── FollowUpBar.jsx         # Follow-up question input
        │   │   └── AgentTracePanel.jsx     # Live execution timeline + tool I/O logs
        │   └── documents/
        │       └── DocumentUploader.jsx    # Upload PDF/TXT & view indexed docs
        └── utils/
            └── formatters.js
```

---

## 3. Frontend & Backend Architecture

```mermaid
flowchart LR
    subgraph Frontend ["Frontend (React + Vite + Tailwind)"]
        UI["Research Workspace UI"]
        PlanUI["Research Plan Editor"]
        TraceUI["Agent Trace Viewer"]
        DocUI["Document Uploader"]
    end

    subgraph Backend ["Backend (Node.js + Express + Zod)"]
        API["REST API + JWT Auth"]
        SSE["SSE / Polling Trace Stream"]
        Orchestrator["Research Service"]
        Graph["LangGraph.js Multi-Agent Workflow"]
        Tools["Web Search & Doc Retrieval Tools"]
    end

    subgraph External ["External & Data Layer"]
        Mongo["MongoDB Atlas"]
        Gemini["Gemini API"]
        Search["Web Search API (Tavily / Google CSE)"]
    end

    UI -->|POST /research/plan| API
    PlanUI -->|PATCH /research/:id/plan & POST /execute| API
    TraceUI -->|GET /research/:id/traces or SSE| SSE
    DocUI -->|POST /documents| API

    API --> Orchestrator
    Orchestrator --> Graph
    Graph --> Gemini
    Graph --> Tools
    Graph -->|Emit traces| SSE
    Tools --> Search
    Tools --> Mongo
    Orchestrator --> Mongo
```

### Key Architectural Decisions
1. **Two-Phase Research Execution (Human-in-the-Loop Plan):**
   - Phase 1 (`POST /api/research/plan`): Runs only the **Research Planner Agent** and returns an editable `researchPlan` (`subQuestions[]`) saved on `ResearchSession` with status `PLAN_READY`.
   - Phase 2 (`POST /api/research/:sessionId/execute`): Accepts the user's edited `researchPlan` (optional inline edits or saved via `PATCH`), transitions the session to `RUNNING`, and invokes the remaining LangGraph pipeline (`WebResearch` + `DocResearch` → `Verification` → `Report`).
2. **Real-Time Observability via SSE + Persistent Traces:**
   - Every agent node start/completion and every tool invocation writes an `AgentTrace` record to MongoDB Atlas **and** publishes an event to an in-memory `EventEmitter` keyed by `sessionId`.
   - Frontend subscribes via `GET /api/research/:sessionId/stream` (Server-Sent Events) with a fallback to `GET /api/research/:sessionId/traces` polling so page refreshes never lose execution history.
3. **Strict Validation Boundary:**
   - All incoming HTTP payloads are validated by Zod middleware before reaching controllers.
   - All LLM outputs use structured JSON schemas (validated by Zod with retry/repair on parse failure) so downstream nodes and the UI receive predictable data.

---

## 4. LangGraph.js Agent State & Workflow

### 4.1 Graph Topology

```mermaid
flowchart TD
    START([Start]) --> ModeCheck{Execution Mode?}
    ModeCheck -->|plan_only| Planner[1. Research Planner Agent]
    Planner --> END_PLAN([Return Editable Plan])

    ModeCheck -->|execute_research| ParallelStart([Dispatch Approved Plan])
    ParallelStart --> WebAgent[2. Web Research Agent]
    ParallelStart --> DocAgent[3. Document Research Agent]
    WebAgent --> Verify[4. Verification Agent]
    DocAgent --> Verify
    Verify --> Report[5. Report Agent]
    Report --> END_REPORT([Save Report & Traces])

    ModeCheck -->|follow_up| FollowUpCheck{Needs New Search?}
    FollowUpCheck -->|yes| ParallelStart
    FollowUpCheck -->|no - answer from verified findings| Report
```

### 4.2 Shared LangGraph State Schema (`ResearchState`)

```javascript
// Conceptual structure using LangGraph Annotation.Root
const ResearchState = {
  sessionId: "string",
  userId: "string",
  userProfile: {
    educationLevel: "string | null",   // e.g. "Undergraduate", "Masters"
    country: "string | null",
    fieldOfStudy: "string | null",
    gpaOrPercentage: "string | null",
    financialNeed: "boolean | null",
    targetYear: "number | null"
  },
  originalQuestion: "string",
  followUpQuestion: "string | null",
  previousReportSummary: "string | null",

  // 1. Planner Output (Editable by user)
  researchPlan: {
    objective: "string",
    subQuestions: [
      {
        id: "string",
        question: "string",
        sourceTargets: ["web", "documents"],
        searchQueries: ["string"],
        enabled: "boolean"
      }
    ]
  },

  // 2 & 3. Raw Findings (Appended via reducers from parallel branches)
  webFindings: [
    {
      findingId: "string",
      subQuestionId: "string",
      scholarshipName: "string",
      claim: "string",
      eligibilityDetails: "string",
      deadline: "string | null",
      awardAmount: "string | null",
      source: {
        sourceId: "string",
        sourceType: "web",
        title: "string",
        url: "string",
        snippet: "string",
        retrievedAt: "ISO8601"
      }
    }
  ],
  docFindings: [
    {
      findingId: "string",
      subQuestionId: "string",
      scholarshipName: "string",
      claim: "string",
      eligibilityDetails: "string",
      deadline: "string | null",
      awardAmount: "string | null",
      source: {
        sourceId: "string",
        sourceType: "uploaded_document | internal_kb",
        title: "string",
        documentId: "string",
        chunkIndex: "number",
        excerpt: "string",
        retrievedAt: "ISO8601"
      }
    }
  ],

  // 4. Verification Output
  verifiedFindings: [
    {
      findingId: "string",
      scholarshipName: "string",
      verifiedClaims: ["string"],
      eligibilityAssessment: {
        status: "likely_eligible | partially_matches | insufficient_info | ineligible_indicator",
        notes: "string"
      },
      confidence: "high | medium | low",
      citations: ["sourceId"]
    }
  ],
  conflicts: [
    {
      conflictId: "string",
      scholarshipName: "string",
      field: "deadline | award_amount | eligibility | application_process | other",
      description: "string",
      positions: [
        { value: "string", sourceId: "string", sourceLabel: "string" }
      ],
      resolutionNote: "string"
    }
  ],
  unansweredQuestions: ["string"],

  // 5. Report Output
  finalReport: {
    title: "string",
    executiveSummary: "string",
    scholarships: ["VerifiedScholarshipReportItem"],
    conflictsSection: ["ConflictItem"],
    unansweredQuestions: ["string"],
    disclaimer: "string",
    citationsMap: "Record<sourceId, CitationMetadata>"
  },

  // Execution metadata & errors
  errors: [
    { agent: "string", message: "string", recoverable: "boolean", timestamp: "ISO8601" }
  ]
};
```

### 4.3 Agent Responsibilities
1. **Research Planner Agent:** Parses the student's question + optional profile into 3–6 focused sub-questions, assigns `sourceTargets` (`web`, `documents`), and generates concrete search queries.
2. **Web Research Agent:** Iterates over enabled sub-questions targeting `web`, invokes `webSearchTool`, extracts structured scholarship facts, and attaches exact URLs + snippets. Never invents URLs.
3. **Document Research Agent:** Queries both `ScholarshipKB` (internal curated MongoDB collection) and `Document` chunks (user-uploaded PDFs/notes) via `docRetrievalTool`. Attaches `documentId` + `chunkIndex` + excerpt.
4. **Verification Agent:** Groups findings by scholarship name, cross-checks deadlines/amounts/eligibility across web and document sources, records `conflicts[]` when sources disagree, drops or flags uncited claims, and outputs `unansweredQuestions[]` when data is missing.
5. **Report Agent:** Generates the final structured report in Markdown + structured JSON sections, preserving inline citation keys (`[S1]`, `[S2]`) and appending the mandatory non-guarantee disclaimer.

---

## 5. Database Collections & Document Models (MongoDB Atlas)

### 5.1 `users`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required |
| `email` | String | Unique, lowercase, indexed |
| `passwordHash` | String | `bcrypt` hash (never returned in API responses) |
| `profile` | Object | Optional `{ educationLevel, country, fieldOfStudy, gpaOrPercentage, targetYear }` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### 5.2 `research_sessions`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId (ref `User`) | Indexed |
| `title` | String | Auto-generated short title from question |
| `originalQuestion` | String | Required |
| `status` | Enum | `PLAN_READY`, `RUNNING`, `COMPLETED`, `PARTIAL_FAILURE`, `FAILED` |
| `researchPlan` | Object | `{ objective, subQuestions[] }` (user-editable) |
| `citations` | Array | Normalized list of all sources (`sourceId`, `sourceType`, `title`, `url`, `documentId`, `snippet`) |
| `conflicts` | Array | Detected conflicts from Verification Agent |
| `report` | Object | Structured report from Report Agent |
| `followUps` | Array | `[{ question, answerReport, createdAt }]` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### 5.3 `documents` (User-Uploaded Files)
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `userId` | ObjectId (ref `User`) | Indexed |
| `filename` | String | Original filename |
| `mimeType` | String | `application/pdf`, `text/plain`, `text/markdown` |
| `sizeBytes` | Number | File size |
| `rawTextLength` | Number | Extracted character count |
| `chunks` | Array | `[{ chunkIndex, text, keywords[] }]` |
| `createdAt` | Date | Upload timestamp |

### 5.4 `scholarship_kb` (Internal Curated Knowledge Base)
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Text-indexed |
| `provider` | String | Sponsoring organization |
| `country` | String | Target study country or eligible nationality |
| `educationLevels` | [String] | e.g., `["Undergraduate", "Masters"]` |
| `fieldsOfStudy` | [String] | e.g., `["STEM", "All"]` |
| `awardAmount` | String | Human-readable award summary |
| `deadline` | String | Deadline text / cycle |
| `eligibilitySummary` | String | Text-indexed criteria |
| `officialUrl` | String | Reference URL |
| `lastVerifiedAt` | Date | Seed/audit date |

### 5.5 `agent_traces`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `sessionId` | ObjectId (ref `ResearchSession`) | Indexed (`sessionId`, `timestamp`) |
| `runId` | String | Distinguishes initial run vs. follow-up run |
| `agentName` | Enum | `ResearchPlanner`, `WebResearch`, `DocumentResearch`, `Verification`, `Report` |
| `eventType` | Enum | `AGENT_STARTED`, `TOOL_CALLED`, `TOOL_RESULT`, `AGENT_COMPLETED`, `AGENT_FAILED` |
| `status` | Enum | `running`, `success`, `empty`, `error` |
| `toolName` | String \| null | e.g. `web_search`, `doc_retrieval` |
| `toolInput` | Mixed \| null | Sanitized input parameters |
| `toolOutputSummary` | Mixed \| null | Truncated/structured output summary + item count |
| `errorMessage` | String \| null | Present on failure |
| `durationMs` | Number \| null | Execution time |
| `timestamp` | Date | Event timestamp |

---

## 6. Tool Interfaces

### 6.1 Web Search Tool (`webSearchTool`)
- **Purpose:** Search external scholarship pages through a modular provider interface (`webSearch.tool.js` → `providers/*`) so search providers can be swapped without touching any LangGraph agent node.
- **Active Provider Selection:**
  - **Production / With Key:** Uses `tavilySearch.provider.js` via `TAVILY_API_KEY`.
  - **Development Fallback (No `TAVILY_API_KEY`):** Uses `mockSearch.provider.js`, returning clearly labelled development-only results (`provider: "mock"`, `isMock: true`) alongside the seeded `scholarship_kb` — never fabricating live search results or citations.
- **Input Schema (Zod):**
  ```json
  {
    "query": "string (min 3, max 300)",
    "maxResults": "number (1..8, default 5)",
    "includeDomains": "string[] (optional)"
  }
  ```
- **Output Schema:**
  ```json
  {
    "status": "success | empty | error",
    "provider": "tavily | mock",
    "isMock": "boolean",
    "query": "string",
    "results": [
      {
        "title": "string",
        "url": "string",
        "snippet": "string",
        "publishedDate": "string | null"
      }
    ],
    "error": "string | null"
  }
  ```
- **Failure Handling:** On timeout/429/network error, returns `{ status: "error", provider, isMock, results: [], error: "..." }` instead of throwing an unhandled exception, allowing the Verification and Report agents to preserve other branches (`PARTIAL_FAILURE`) and note the gap.

### 6.2 Document Retrieval Tool (`docRetrievalTool`)
- **Purpose:** Search across both the user's uploaded `documents` and the internal `scholarship_kb` collection.
- **Input Schema (Zod):**
  ```json
  {
    "query": "string (min 2, max 300)",
    "userId": "string",
    "documentIds": "string[] (optional filter)",
    "topK": "number (1..10, default 5)"
  }
  ```
- **Output Schema:**
  ```json
  {
    "status": "success | empty | error",
    "query": "string",
    "results": [
      {
        "sourceType": "uploaded_document | internal_kb",
        "documentId": "string",
        "title": "string",
        "chunkIndex": "number",
        "excerpt": "string",
        "score": "number",
        "officialUrl": "string | null"
      }
    ],
    "error": "string | null"
  }
  ```
- **MVP Retrieval Strategy:** MongoDB `$text` search + keyword/TF-IDF overlap scoring over `chunks` and `scholarship_kb` (fast, zero external vector DB setup, deterministic).

---

## 7. Citation & Conflict Handling Strategy

1. **Normalized Citation Registry:**
   - Every finding created by `WebResearch` or `DocumentResearch` receives a deterministic `sourceId` (`S1`, `S2`, ...).
   - `sourceId` maps to either a web URL (`url`, `title`, `retrievedAt`) or a document reference (`documentId`, `title`, `chunkIndex`, `excerpt`).
   - The Report Agent is instructed to cite only valid `sourceId`s present in `state.verifiedFindings`. A post-generation check strips or flags any `[Sx]` reference not found in the registry.
2. **Conflict Detection:**
   - The Verification Agent compares attributes (`deadline`, `awardAmount`, `eligibility`, `requiredDocuments`) for the same scholarship across multiple sources.
   - If two sources report differing values (e.g., Internal KB says `$10,000` / `March 15` while Official Web Page says `$12,000` / `April 1`), it creates a `ConflictItem` listing both positions and their `sourceId`s.
   - Conflicts are surfaced in a dedicated **Conflicts & Uncertainties** section in the report and highlighted in the UI `ConflictsPanel` rather than silently picking one.
3. **Empty / Uncertain Data:**
   - If a sub-question yields zero results, the Verification Agent adds it to `unansweredQuestions[]` so the student knows what could not be verified.

---

## 8. Technical Risks & 20-Hour Hackathon MVP Scope

### 8.1 Technical Risks & Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| **LangGraph.js State / Branch Merge Complexity** | Medium | Keep `ResearchState` flat with typed reducers; isolate all 5 agents as pure node functions in `agents/nodes/`. |
| **LLM JSON Parse / Schema Drift** | High | Use Gemini structured output + Zod `.safeParse()` with 1 automatic repair retry and graceful fallback. |
| **Web Search Rate Limits / Empty Results** | Medium | Cache identical search queries per session; handle `empty`/`error` tool status cleanly in Verification Agent. |
| **PDF Parsing Edge Cases** | Medium | Limit MVP uploads to text-based PDFs (`pdf-parse`) and `.txt`/`.md` under 5 MB; reject scanned image PDFs with a clear message. |
| **Two-Developer Merge Conflicts** | Medium | Freeze `docs/API_CONTRACT.md` early; Dev A owns `backend/`, Dev B owns `frontend/`. |

### 8.2 Realistic 20-Hour MVP Scope
- **In Scope (Must-Have for Demo):**
  - JWT Auth (Register/Login) + basic student profile.
  - Curated `scholarship_kb` seed (15–20 real scholarships) + PDF/TXT document upload.
  - Full 5-agent pipeline: Editable Plan → Web + Doc/KB Research → Verification (with conflict detection) → Structured Report.
  - Visible Agent Execution Trace panel (live SSE + persisted logs showing tool names, inputs, outputs, status).
  - Follow-up question support on completed reports.
- **Out of Scope (Post-Hackathon):**
  - Vector embeddings / Pinecone / pgvector (use MongoDB text + keyword scoring for MVP).
  - OCR for scanned PDFs.
  - Multi-user real-time collaboration or email notifications.
  - Automated scholarship application submission (explicitly prohibited).
