# ScholarshipSaathi — System Architecture & Engineering Documentation

> **Project:** ScholarshipSaathi  
> **Hackathon Theme:** Theme 4 – Research & Knowledge Agents  
> **Architecture:** React + Node.js + Supabase + LangGraph  
> **AI Integration:** Google Gemini + Tavily

---

# 1. Executive Summary

**ScholarshipSaathi** is an AI-powered scholarship research assistant designed to simplify scholarship discovery, investigation, comparison, and understanding.

Instead of acting as a generic chatbot or an automated application submission tool, ScholarshipSaathi uses a structured, multi-agent research workflow.

The platform follows five major stages:

1. **Plan:** Understands the student's requirements and creates a structured, editable research plan.
2. **Investigate:** Searches external web sources and analyses uploaded documents.
3. **Verify:** Checks findings, identifies conflicting information, and highlights uncertainties.
4. **Synthesize:** Generates organised research reports with source references.
5. **Follow Up:** Supports additional questions based on previous research findings.

The system uses five specialised AI agents coordinated through LangGraph.

## Core Guardrails

- **Source-Based Findings:** Research claims should be supported by retrieved sources or clearly identified as unverified.
- **No Eligibility Guarantees:** The platform highlights potential eligibility matches without guaranteeing acceptance.
- **No Auto-Submission:** ScholarshipSaathi does not submit scholarship applications on behalf of students.
- **Backend-Only Secrets:** API keys, database credentials, and JWT secrets remain on the backend.
- **Transparent Research:** Conflicting or uncertain information should be identified rather than silently presented as verified facts.

---

# 2. Project Folder Structure

The following structure represents the confirmed backend organisation.

```text
Scholarship-Sathi/
├── docs/
│   ├── ARCHITECTURE.md
│   └── API_CONTRACT.md
│
├── backend/
│   ├── src/
│   │   ├── agents/
│   │   │   ├── state.js
│   │   │   └── nodes/
│   │   │       ├── planner.node.js
│   │   │       ├── webResearch.node.js
│   │   │       ├── docResearch.node.js
│   │   │       ├── verification.node.js
│   │   │       └── report.node.js
│   │   │
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   ├── env.js
│   │   │   └── supabase.js
│   │   │
│   │   ├── middleware/
│   │   │   ├── error.middleware.js
│   │   │   ├── rateLimit.middleware.js
│   │   │   ├── upload.middleware.js
│   │   │   └── validate.middleware.js
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── document.routes.js
│   │   │   ├── health.routes.js
│   │   │   └── research.routes.js
│   │   │
│   │   ├── seeds/
│   │   │   └── scholarships.seed.js
│   │   │
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── document.service.js
│   │   │   ├── llm.service.js
│   │   │   ├── research.service.js
│   │   │   └── trace.service.js
│   │   │
│   │   ├── tools/
│   │   │   ├── webSearch.tool.js
│   │   │   └── providers/
│   │   │       ├── mockSearch.provider.js
│   │   │       └── tavilySearch.provider.js
│   │   │
│   │   ├── validators/
│   │   │   ├── auth.validator.js
│   │   │   ├── document.validator.js
│   │   │   └── research.validator.js
│   │   │
│   │   └── db/
│   │       └── migrations/
│   │           ├── 001_init.sql
│   │           └── 002_storage_bucket.sql
│   │
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── services/
    │   └── App.jsx
    └── package.json
```

*Note: The frontend structure above is a high-level representation. The backend tree lists the confirmed files.*

---

# 3. Frontend and Backend Architecture

ScholarshipSaathi follows a client-server architecture.

```mermaid
flowchart TD
    A[Student] --> B[React + Vite Frontend]
    B --> C[Express REST API]

    C --> D[JWT Authentication]
    C --> E[Research Service]
    C --> F[Document Service]

    E --> G[LangGraph Workflow]
    F --> H[Supabase Storage]

    G --> I[Research Planner]
    I --> J[Web Research]
    I --> K[Document Research]

    J --> L[Tavily Search]
    K --> M[Supabase PostgreSQL]

    J --> N[Verification Agent]
    K --> N

    N --> O[Report Agent]
    O --> P[Research Report]

    E --> M
    F --> M
    G --> Q[Agent Trace Service]

    P --> B
```

## 3.1 Frontend Layer

**Technologies:** React.js, Vite, Tailwind CSS.

The frontend provides the user interface for interacting with ScholarshipSaathi.

Main sections include:

- Landing Page
- Login and Registration
- Dashboard
- Research Workspace
- Research Results
- Student Profile

The frontend communicates with the backend through REST API requests.

A sample-view option allows users and judges to explore the interface without registering.

## 3.2 Backend Layer

**Technologies:** Node.js, Express.js.

The backend manages:

- API routing and request handling.
- User authentication using JWT.
- Request validation using Zod.
- Research session management.
- Document processing and storage.
- AI agent coordination.
- Database communication.
- Agent execution traces.

---

# 4. Multi-Agent AI Architecture

ScholarshipSaathi uses five specialised agents coordinated through LangGraph.

## Agent 1: Research Planner

**File:** `planner.node.js`

Responsibilities:
- Understands the student's research question.
- Identifies the main research objective.
- Breaks the objective into smaller sub-questions.
- Creates a structured research plan.
- Supports an editable plan before execution.

## Agent 2: Web Research

**File:** `webResearch.node.js`

Responsibilities:
- Searches for relevant scholarship information.
- Uses the web search tool.
- Retrieves scholarship details from online sources.
- Collects source URLs and supporting information.

**External service:** Tavily Search API.

## Agent 3: Document Research

**File:** `docResearch.node.js`

Responsibilities:
- Analyses uploaded documents.
- Retrieves relevant document content.
- Searches available internal scholarship information.
- Extracts useful findings for the research process.

## Agent 4: Verification

**File:** `verification.node.js`

Responsibilities:
- Examines research findings.
- Identifies conflicting information.
- Checks eligibility-related details.
- Highlights missing or uncertain information.
- Helps maintain source-backed research results.

## Agent 5: Report

**File:** `report.node.js`

Responsibilities:
- Organises verified research findings.
- Generates structured reports.
- Includes citations and relevant source information.
- Presents conflicts and unanswered questions.
- Includes appropriate research disclaimers.

## 4.1 Shared Agent State

**File:** `agents/state.js`

The shared research state allows agents to exchange information throughout the workflow.

It supports information such as:

- Student profile and research question.
- Research plan and sub-questions.
- Web research findings.
- Document research findings.
- Verified findings.
- Conflicts and uncertainties.
- Final report.
- Execution errors and metadata.

---

# 5. Research Execution Workflow

ScholarshipSaathi follows a structured research process with human involvement.

```mermaid
flowchart TD
    A[Student Research Question] --> B[Research Planner]
    B --> C[Editable Research Plan]
    C --> D{Plan Approved?}

    D -->|No| C
    D -->|Yes| E[Research Execution]

    E --> F[Web Research Agent]
    E --> G[Document Research Agent]

    F --> H[Verification Agent]
    G --> H

    H --> I[Report Agent]
    I --> J[Structured Research Report]
    J --> K[Follow-up Questions]
```

### Phase 1: Research Planning

The Research Planner creates a structured research plan based on the student's requirements.

The student can review and edit the plan before approving it.

### Phase 2: Research Execution

After approval, the system gathers information from web sources and available documents.

### Phase 3: Verification

The Verification Agent examines the collected information and identifies conflicts, uncertainties, or missing details.

### Phase 4: Report Generation

The Report Agent organises the findings into a structured research report.

### Phase 5: Follow-Up

Students can ask additional questions to continue their research.

---

# 6. Database Architecture — Supabase PostgreSQL

ScholarshipSaathi uses **Supabase PostgreSQL** as its primary relational database.

Database configuration is managed through:

```text
backend/src/config/
├── db.js
├── env.js
└── supabase.js
```

Database migrations are maintained in:

```text
backend/src/db/migrations/
├── 001_init.sql
└── 002_storage_bucket.sql
```

## 6.1 Database Tables

The initial database migration defines seven tables.

### 1. users

Stores registered student accounts.

| Field | Description |
|---|---|
| id | UUID primary key |
| name | Student name |
| email | Unique email address, case-insensitive |
| password_hash | Hashed password |
| profile | Student profile in JSONB |
| created_at | Account creation timestamp |
| updated_at | Last update timestamp |

### 2. documents

Stores uploaded document metadata and Supabase Storage references.

| Field | Description |
|---|---|
| id | UUID primary key |
| user_id | Reference to users |
| filename | Original file name |
| mime_type | Supported document format |
| size_bytes | File size |
| raw_text_length | Extracted text length |
| storage_bucket | Storage bucket name |
| storage_path | Object path in storage |
| created_at | Upload timestamp |

### 3. document_chunks

Stores extracted document text in searchable chunks.

| Field | Description |
|---|---|
| id | UUID primary key |
| document_id | Reference to documents |
| user_id | Reference to users |
| chunk_index | Position of the chunk |
| text | Extracted text |
| keywords | Associated keywords |
| tsv | Generated full-text search vector |

A GIN index on the generated `tsv` column supports PostgreSQL full-text search.

### 4. scholarship_kb

Stores curated scholarship information.

| Field | Description |
|---|---|
| id | UUID primary key |
| name | Scholarship name |
| provider | Sponsoring organisation |
| country | Scholarship country |
| education_levels | Supported education levels |
| fields_of_study | Eligible study fields |
| award_amount | Award information |
| deadline | Application deadline |
| eligibility_summary | Eligibility requirements |
| official_url | Official scholarship reference |
| last_verified_at | Last verification timestamp |

A generated search vector and GIN index support scholarship information retrieval.

### 5. research_sessions

Stores student research sessions and workflow information.

| Field | Description |
|---|---|
| id | UUID primary key |
| user_id | Reference to users |
| title | Research session title |
| original_question | Initial research question |
| document_ids | Associated document IDs |
| profile_snapshot | Student profile snapshot |
| status | Research execution status |
| plan_approved | Plan approval status |
| research_plan | Editable research plan in JSONB |
| report_id | Reference to generated report |
| citations | Research citations |
| errors | Research execution errors |
| follow_ups | Follow-up question history |

Supported statuses include `PLAN_READY`, `PLAN_APPROVED`, `RUNNING`, `COMPLETED`, `PARTIAL_FAILURE`, and `FAILED`.

### 6. research_reports

Stores generated research reports.

| Field | Description |
|---|---|
| id | UUID primary key |
| session_id | Associated research session |
| user_id | Report owner |
| run_id | Research execution identifier |
| title | Report title |
| executive_summary | Summary of findings |
| scholarships | Scholarship findings in JSONB |
| conflicts_section | Conflicting information |
| unanswered_questions | Unanswered research questions |
| warnings | Research warnings |
| disclaimer | Research disclaimer |

### 7. agent_traces

Stores AI agent execution events.

| Field | Description |
|---|---|
| id | UUID primary key |
| session_id | Associated research session |
| user_id | Associated user |
| run_id | Research execution identifier |
| agent_name | Executing agent |
| event_type | Execution event |
| status | Execution status |
| tool_name | Tool used |
| tool_input | Sanitised tool input |
| tool_output_summary | Tool result summary |
| error_message | Error information |
| duration_ms | Execution duration |
| timestamp | Event timestamp |

Supported agents include ResearchPlanner, WebResearch, DocumentResearch, Verification, Report, and System.

---

# 7. Supabase Storage Architecture

ScholarshipSaathi uses Supabase Storage for uploaded student documents.

**Bucket:** `scholarship-documents`

The bucket is configured as private.

| Configuration | Value |
|---|---|
| Bucket name | scholarship-documents |
| Public access | Disabled |
| Maximum file size | 5 MB |
| Supported formats | PDF, TXT, Markdown |

Supported MIME types:

- `application/pdf`
- `text/plain`
- `text/markdown`
- `text/x-markdown`

Uploaded files are associated with document metadata stored in PostgreSQL.

The document service manages document processing and storage operations.

---

# 8. External AI and Search Services

## Google Gemini

Used through the backend LLM service.

Responsibilities:
- AI-powered research planning.
- Structured research processing.
- Analysis of research findings.
- Report generation.

## Tavily Search

Used for external web research.

Responsibilities:
- Discovering scholarship information.
- Retrieving relevant online sources.
- Providing search results to the Web Research Agent.

## Mock Search Provider

A development fallback provider is available through:

`mockSearch.provider.js`

The provider structure allows the search implementation to use Tavily or clearly labelled mock results depending on configuration.

Mock results must not be represented as verified live web research.

---

# 9. Backend Services and Middleware

## 9.1 Services

| Service | Responsibility |
|---|---|
| auth.service.js | Authentication operations |
| document.service.js | Document processing and storage |
| llm.service.js | Gemini integration |
| research.service.js | Research workflow and session management |
| trace.service.js | Agent execution trace management |

## 9.2 Middleware

| Middleware | Responsibility |
|---|---|
| error.middleware.js | Centralised error handling |
| rateLimit.middleware.js | Request rate limiting |
| upload.middleware.js | Document upload handling |
| validate.middleware.js | Request validation |

## 9.3 API Routes

| Route File | Responsibility |
|---|---|
| auth.routes.js | Registration and login |
| document.routes.js | Document operations |
| health.routes.js | Backend health checks |
| research.routes.js | Research sessions and execution |

## 9.4 Validators

Zod schemas are maintained in:

- `auth.validator.js`
- `document.validator.js`
- `research.validator.js`

These validate incoming requests and help maintain predictable data structures.

---

# 10. Security Architecture

Security is an important part of ScholarshipSaathi.

### Authentication
- JWT-based authentication.
- Password hashing.
- Protected backend endpoints.

### Database Security
- PostgreSQL Row-Level Security enabled on all seven application tables.
- Backend ownership checks using the authenticated user ID.
- Foreign-key constraints and cascading deletion for associated user data.

### Document Security
- Private Supabase Storage bucket.
- Supported MIME-type restrictions.
- File-size restrictions.
- User-associated document records.

### API Security
- CORS configuration.
- Request validation.
- Rate limiting.
- Centralised error handling.

### Secret Management

Sensitive configuration is maintained in backend environment variables.

Examples include:

- `DATABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`
- `TAVILY_API_KEY`
- `JWT_SECRET`

These values must never be committed to the public repository or exposed in frontend code.

---

# 11. Deployment Architecture

ScholarshipSaathi uses separate hosting services for the frontend and backend.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Supabase PostgreSQL |
| Document Storage | Supabase Storage |
| AI Model | Google Gemini |
| Web Search | Tavily |

The frontend communicates with the deployed backend through the configured API base URL.

The backend connects to Supabase and external AI/search services using server-side environment variables.

---

# 12. Technical Scope and Future Improvements

## Current Project Scope

- Student registration and login.
- Student profile management.
- Scholarship discovery interface.
- Editable AI research planning.
- Five-agent research workflow.
- Web research integration.
- Uploaded document analysis.
- Verification and conflict identification.
- Structured research reports.
- Agent execution traces.
- Sample-view access for demonstration.

## Potential Future Improvements

- More scholarship data sources.
- Advanced semantic document search.
- Improved scholarship matching.
- Automated deadline reminders.
- Multilingual scholarship research.
- More detailed research analytics.
- OCR support for scanned documents.

---

# 13. Important Demonstration Disclaimer

Some scholarship opportunities and research results shown in the demonstration use illustrative sample data for UI preview purposes.

They are not verified live scholarship recommendations.

Students should always confirm eligibility, deadlines, and application requirements through official scholarship sources.

---

# 14. Conclusion

ScholarshipSaathi combines modern web technologies, relational database architecture, and a specialised multi-agent AI workflow to simplify scholarship research.

By bringing research planning, information discovery, document analysis, verification, and reporting into one platform, ScholarshipSaathi aims to make educational funding information more organised, accessible, and easier to understand.

**ScholarshipSaathi — Making scholarship research simpler, smarter, and more accessible.**
