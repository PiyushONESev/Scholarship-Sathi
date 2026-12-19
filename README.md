# 🎓 ScholarshipSaathi
### Your AI-Powered Scholarship Research Assistant

**Making scholarship discovery simpler, smarter, and more accessible.**

ScholarshipSaathi is an AI-powered platform designed to help students discover, research, and understand scholarship opportunities through an intelligent multi-agent research system.

---

## 🚩 Problem Statement

Many students struggle to find scholarships that match their academic background, financial needs, and career goals.

Scholarship information is scattered across multiple websites, government portals, and documents. Understanding eligibility criteria, verifying information, managing deadlines, and comparing opportunities can be confusing and time-consuming.

As a result, deserving students may miss valuable financial support simply because scholarship research is difficult to manage.

### Key Pain Points
- Scattered scholarship information across multiple platforms.
- Complex and confusing eligibility requirements.
- Difficulty verifying accurate and updated information.
- Missed application deadlines.
- Time-consuming manual research.
- Lack of personalised scholarship recommendations.

---

## 💡 Our Solution

ScholarshipSaathi brings scholarship research into one organised platform.

It uses AI-powered agents to understand student requirements, plan research, search online sources, analyse uploaded documents, verify findings, and generate structured reports.

Our goal is to reduce manual research effort and make scholarship information easier to access and understand.

---

## ✨ Key Features

- **Student Profile:** Organise academic and personal requirements for research.
- **Scholarship Discovery:** Explore scholarship opportunities across different regions.
- **AI Research Planning:** Generate structured research plans.
- **Web Research:** Search relevant online sources for scholarship information.
- **Document Analysis:** Extract useful information from uploaded documents.
- **Information Verification:** Identify conflicting or inconsistent findings.
- **Research Reports:** Present findings in an organised format.
- **Sample View:** Allow users and judges to explore the platform without creating an account.

---

## 🤖 Multi-Agent AI System

ScholarshipSaathi uses five specialised agents powered by LangGraph:

| Agent | Responsibility |
|---|---|
| Research Planner | Creates a structured research plan. |
| Web Research | Searches online sources for scholarship information. |
| Document Research | Analyses uploaded documents. |
| Verification | Checks findings and identifies conflicts. |
| Report | Organises findings into structured reports. |

---

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | Supabase PostgreSQL |
| AI Model | Google Gemini |
| Agent Framework | LangGraph |
| Web Search | Tavily |
| Authentication | JWT |
| Deployment | Vercel (Frontend), Render (Backend) |

---

## 🏗️ System Architecture

1. Student interacts with the React frontend.
2. Frontend communicates with the Express backend through REST APIs.
3. Backend processes research requests and coordinates the LangGraph agents.
4. Gemini powers AI-based reasoning and structured outputs.
5. Tavily supports online information discovery.
6. Supabase stores application data and supports document storage.
7. Research findings are organised into reports and displayed on the frontend.

---

## 🚀 Getting Started

### Prerequisites
- Node.js and npm
- Supabase project
- Google Gemini API key
- Tavily API key

### 1. Clone the repository

```bash
git clone https://github.com/PiyushONESev/Scholarship-Sathi.git
cd Scholarship-Sathi
```

### 2. Install dependencies

```bash
cd backend
npm install
```

```bash
cd ../frontend
npm install
```

### 3. Configure environment variables

Create the required `.env` files using the provided environment examples, if available.

Configure the backend with the required database, authentication, Gemini, and Tavily settings.

Configure the frontend API base URL to point to the backend.

**Never commit API keys, passwords, JWT secrets, or other credentials to GitHub.**

### 4. Run the application

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Open the local Vite URL displayed in your terminal.

---

## 🌐 Live Demo

- **Frontend:** https://scholarship-sathi-frontend.vercel.app
- **Backend Health Check:** https://scholarship-sathi-3t29.onrender.com/api/health

---

## 📌 Important Note

Some scholarship opportunities and research results displayed in the demonstration are illustrative sample data for UI preview purposes. They are not verified live scholarship recommendations. Always verify eligibility, deadlines, and application details through official scholarship sources.

---

## 🎯 Our Vision

We believe that students should not miss educational opportunities because scholarship information is difficult to find.

**ScholarshipSaathi aims to make scholarship research more organised, accessible, and student-friendly.**

---

### Built with ❤️ for students, by students.
