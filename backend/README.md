# ScholarshipSaathi Backend

Express.js + Mongoose + LangGraph.js + Gemini API backend for **ScholarshipSaathi**, implementing the contract defined in [docs/API_CONTRACT.md](../docs/API_CONTRACT.md) and architecture in [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

## Tech Stack
- **Runtime:** Node.js (ES Modules)
- **Web Framework:** Express.js
- **Database:** MongoDB Atlas (Mongoose)
- **AI & Orchestration:** Gemini API (`@google/genai`) + LangGraph.js (`@langchain/langgraph`)
- **Web Search:** Modular provider (`TAVILY_API_KEY` → Tavily API, or clearly labelled dev mock adapter)
- **Validation & Security:** Zod, JWT, bcryptjs, Helmet, Multer (5 MB limit, PDF/TXT/MD magic-byte checks), `express-rate-limit`

## Setup

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Fill in `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and optionally `TAVILY_API_KEY`.

3. Run the development server:
   ```bash
   npm run dev
   ```
   Or production mode:
   ```bash
   npm start
   ```

4. Verify health endpoint:
   ```bash
   curl http://localhost:5000/api/health
   ```

## Folder Structure
- `src/config/` — Zod-validated environment config & MongoDB connection
- `src/middleware/` — JWT auth, Zod request validation, rate limiting, Multer upload checks, centralized error handler
- `src/models/` — Mongoose models (`User`, `ResearchSession`, `ResearchReport`, `Document`, `ScholarshipKB`, `AgentTrace`)
- `src/validators/` — Zod schemas for auth, documents, research plans, reports, and traces
- `src/routes/` & `src/controllers/` — REST & SSE endpoints
- `src/services/` — Business logic, atomic job locking, stale-run watchdog, trace sanitization, Gemini wrapper
- `src/tools/` — Modular `webSearchTool` (Tavily / mock adapter) and `docRetrievalTool`
- `src/agents/` — LangGraph.js `ResearchState`, 5 agent nodes, and compiled `StateGraph`s
