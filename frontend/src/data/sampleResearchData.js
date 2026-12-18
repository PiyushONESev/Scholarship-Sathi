/**
 * SAMPLE DATA ONLY FOR UI DEVELOPMENT
 * ---------------------------------------------------------------------------
 * Every item in this module is illustrative sample data designed to match
 * `docs/API_CONTRACT.md`. It is NOT live verified scholarship research.
 * Always display the sample-data banner whenever this module is rendered.
 */

export const SAMPLE_DATA_NOTICE = {
  badge: 'Sample UI Data',
  title: 'Illustrative Preview Mode — Not Verified Live Research',
  description:
    'The research plans, agent traces, scholarship entries, and citations shown here are sample mock data for frontend UI development. Connect the ScholarshipSaathi backend and verify every deadline and eligibility rule on official provider portals.',
};

export const SAMPLE_STUDENT_PROFILE = {
  fullName: 'Aarav Sharma',
  email: 'aarav.sharma@example.edu',
  educationLevel: 'Undergraduate (Final Year)',
  institution: 'National Institute of Technology, Pune',
  fieldOfStudy: 'Computer Science & Engineering',
  courseName: 'B.Tech in Computer Science',
  currentYear: '4th Year (Graduating 2027)',
  targetDegree: 'Masters (MS / M.Sc.)',
  targetYear: 2027,
  gpaOrPercentage: '8.74 / 10.0 CGPA',
  country: 'India',
  stateOrCity: 'Pune, Maharashtra',
  preferredDestinations: ['Germany', 'United Kingdom', 'Singapore'],
  fundingFocus: ['Full Tuition Waiver', 'Monthly Living Stipend', 'Merit-Based'],
  financialNeedConsidered: true,
  languageTests: 'IELTS 7.5 (Planned GRE: Q166 / V156)',
  notes:
    'Interested in AI/ML systems research; open to both government-funded (DAAD, Chevening) and university merit fellowships.',
};

export const QUICK_RESEARCH_SUGGESTIONS = [
  {
    id: 'sug-1',
    category: 'Masters Abroad',
    title: 'MS Computer Science in Germany (2027)',
    question:
      'Which merit-based scholarships can an Indian Computer Science undergrad apply to for a Masters in Germany in 2027?',
    tags: ['DAAD', 'Germany', '2027 Intake'],
  },
  {
    id: 'sug-2',
    category: 'STEM Fellowships',
    title: 'Fully Funded AI & Data Science Fellowships in Europe',
    question:
      'Compare Erasmus Mundus and country-specific STEM scholarships in Europe for international students with 8.5+ CGPA.',
    tags: ['Erasmus Mundus', 'STEM', 'Full Funding'],
  },
  {
    id: 'sug-3',
    category: 'Domestic & Merit',
    title: 'Postgraduate Overseas Grants for Indian Applicants',
    question:
      'What are the eligibility criteria, bond rules, and deadlines for JN Tata Endowment and Inlaks Shivdasani Scholarships?',
    tags: ['JN Tata', 'Inlaks', 'India'],
  },
  {
    id: 'sug-4',
    category: 'Need + Merit',
    title: 'UK Taught Masters Funding Without Work Experience',
    question:
      'Which UK scholarships for taught Masters degrees do not require two years of full-time work experience?',
    tags: ['UK', 'Fresh Graduates', 'Tuition + Stipend'],
  },
];

export const SAMPLE_SESSIONS = [
  {
    id: 'sample-session-daad-2027',
    isSampleData: true,
    title: 'MS Computer Science Scholarships in Germany (2027)',
    status: 'COMPLETED',
    planApproved: true,
    activeRunId: null,
    createdAt: '2026-12-16T09:15:00.000Z',
    updatedAt: '2026-12-16T09:18:40.000Z',
    originalQuestion:
      'Which merit-based scholarships can an Indian Computer Science undergrad apply to for a Masters in Germany in 2027?',
    documentIds: ['doc-sample-1'],
    researchPlan: {
      objective:
        'Identify, cross-verify, and summarize 2027 Masters scholarship options in Germany relevant to an Indian Computer Science undergraduate applicant.',
      subQuestions: [
        {
          id: 'sq-1',
          question:
            'What are the eligibility requirements, stipend details, and application windows for DAAD Study Scholarships and EPOS programs for Indian applicants?',
          sourceTargets: ['web', 'documents'],
          searchQueries: [
            'DAAD scholarship Masters Germany Indian students 2027',
            'DAAD EPOS computer science eligibility work experience',
          ],
          enabled: true,
        },
        {
          id: 'sq-2',
          question:
            'Which German political or university foundations (Deutschlandstipendium, Heinrich Böll, Konrad-Adenauer) accept incoming international CS students?',
          sourceTargets: ['web'],
          searchQueries: [
            'Deutschlandstipendium international Masters computer science',
            'Heinrich Boll Foundation scholarship international Masters Germany',
          ],
          enabled: true,
        },
        {
          id: 'sq-3',
          question:
            'Are there Indian outbound endowments (such as JN Tata Endowment) usable toward German public universities?',
          sourceTargets: ['documents', 'web'],
          searchQueries: [
            'JN Tata Endowment Germany Masters eligibility',
          ],
          enabled: true,
        },
      ],
    },
    agents: [
      {
        agentName: 'Planner',
        role: 'Decomposes question into verifiable sub-questions',
        status: 'completed',
        durationMs: 1840,
        summary: 'Generated 3 structured sub-questions across web & document targets.',
      },
      {
        agentName: 'WebResearch',
        role: 'Queries official scholarship portals & web sources',
        status: 'completed',
        durationMs: 5420,
        summary: 'Retrieved 9 snippets across DAAD, Deutschlandstipendium, and foundation pages.',
      },
      {
        agentName: 'DocumentResearch',
        role: 'Searches uploaded PDFs and internal knowledge base',
        status: 'completed',
        durationMs: 2310,
        summary: 'Matched 4 excerpts from uploaded guide & internal KB.',
      },
      {
        agentName: 'Verification',
        role: 'Cross-checks criteria, dates, and detects conflicts',
        status: 'completed',
        durationMs: 3150,
        summary: 'Flagged 1 deadline discrepancy and verified 3 scholarship records.',
      },
      {
        agentName: 'Report',
        role: 'Synthesizes cited findings and open questions',
        status: 'completed',
        durationMs: 2680,
        summary: 'Compiled executive summary, eligibility notes, and [S1]-[S4] citations.',
      },
    ],
    traces: [
      {
        id: 'tr-101',
        runId: 'run-sample-1001',
        agentName: 'Planner',
        eventType: 'AGENT_COMPLETED',
        status: 'success',
        toolName: 'plan_decomposer',
        toolInput: {
          question:
            'Which merit-based scholarships can an Indian Computer Science undergrad apply to for a Masters in Germany in 2027?',
        },
        toolOutputSummary: {
          subQuestionCount: 3,
          targets: ['web', 'documents'],
        },
        errorMessage: null,
        durationMs: 1840,
        timestamp: '2026-12-16T09:15:10.000Z',
      },
      {
        id: 'tr-102',
        runId: 'run-sample-1001',
        agentName: 'WebResearch',
        eventType: 'TOOL_RESULT',
        status: 'success',
        toolName: 'web_search',
        toolInput: {
          query: 'DAAD scholarship Masters Germany Indian students 2027',
        },
        toolOutputSummary: {
          resultCount: 4,
          topTitles: [
            'DAAD Scholarships Database — All Disciplines',
            'Study in Germany — Funding Overview',
          ],
        },
        errorMessage: null,
        durationMs: 2710,
        timestamp: '2026-12-16T09:15:14.000Z',
      },
      {
        id: 'tr-103',
        runId: 'run-sample-1001',
        agentName: 'DocumentResearch',
        eventType: 'TOOL_RESULT',
        status: 'success',
        toolName: 'doc_retrieval',
        toolInput: {
          query: 'JN Tata Endowment Germany Masters eligibility',
          documentIds: ['doc-sample-1'],
        },
        toolOutputSummary: {
          resultCount: 3,
          topTitles: [
            'Curated KB: Outbound Indian Endowments (Sample)',
            'Uploaded: europe-cs-funding-notes.pdf',
          ],
        },
        errorMessage: null,
        durationMs: 2310,
        timestamp: '2026-12-16T09:15:15.000Z',
      },
      {
        id: 'tr-104',
        runId: 'run-sample-1001',
        agentName: 'WebResearch',
        eventType: 'TOOL_RESULT',
        status: 'success',
        toolName: 'web_search',
        toolInput: {
          query: 'Deutschlandstipendium international Masters computer science',
        },
        toolOutputSummary: {
          resultCount: 5,
          topTitles: [
            'Deutschlandstipendium Federal Portal',
            'TU Munich Scholarship Guide for Incoming M.Sc.',
          ],
        },
        errorMessage: null,
        durationMs: 2710,
        timestamp: '2026-12-16T09:15:17.000Z',
      },
      {
        id: 'tr-105',
        runId: 'run-sample-1001',
        agentName: 'Verification',
        eventType: 'AGENT_COMPLETED',
        status: 'success',
        toolName: 'claim_verifier',
        toolInput: {
          candidateCount: 4,
          citationCount: 4,
        },
        toolOutputSummary: {
          verifiedCount: 3,
          conflictsDetected: 1,
        },
        errorMessage: null,
        durationMs: 3150,
        timestamp: '2026-12-16T09:15:21.000Z',
      },
      {
        id: 'tr-106',
        runId: 'run-sample-1001',
        agentName: 'Report',
        eventType: 'AGENT_COMPLETED',
        status: 'success',
        toolName: 'report_synthesizer',
        toolInput: {
          verifiedCount: 3,
          conflictCount: 1,
        },
        toolOutputSummary: {
          scholarshipsReported: 3,
          citationsAttached: 4,
        },
        errorMessage: null,
        durationMs: 2680,
        timestamp: '2026-12-16T09:15:24.000Z',
      },
    ],
    report: {
      title: '2027 MS Computer Science Scholarship Research Brief — Germany',
      executiveSummary:
        'Sample preview summary: Public universities in most German states charge low semester contributions rather than high tuition, so primary funding targets living expenses (~934–992 EUR/month benchmark). Three illustrative pathways stand out for a final-year Indian CS undergraduate: DAAD Study Scholarships (All Disciplines), university-administered Deutschlandstipendium awards, and the India-based JN Tata Endowment loan-scholarship. One date conflict was flagged between a cached KB note and an official portal entry.',
      scholarships: [
        {
          id: 'sch-1',
          name: 'DAAD Study Scholarships — Master Studies for All Academic Disciplines',
          provider: 'German Academic Exchange Service (DAAD)',
          awardSummary: 'Illustrative sample: Monthly stipend (~934 EUR benchmark), travel allowance & health insurance contribution',
          deadline: 'Typically October–November prior to intake year (verify exact country portal date)',
          eligibilityAssessment: {
            status: 'likely_eligible',
            notes:
              'Matches a final-year Bachelor student in Computer Science targeting a consecutive Masters. Requires strong academic standing and verification of the 6-year graduation rule.',
            criteria: [
              'Completed or final-year undergraduate degree by enrollment',
              'Above-average academic record (sample profile 8.74 CGPA aligns well)',
              'University admission proof required before funding start',
            ],
          },
          confidence: 'high',
          citations: ['S1', 'S3'],
        },
        {
          id: 'sch-2',
          name: 'Deutschlandstipendium (University-Administered Merit Award)',
          provider: 'German Federal Ministry & Participating Universities',
          awardSummary: 'Illustrative sample: 300 EUR/month (co-funded 50% federal / 50% private sponsors)',
          deadline: 'Varies by admitting German university (often post-admission summer window)',
          eligibilityAssessment: {
            status: 'partially_matches',
            notes:
              'Awarded directly by individual universities (e.g., TUM, RWTH) rather than centrally; not all universities allow pre-enrollment applications.',
            criteria: [
              'High academic achievement & social/extracurricular engagement',
              'Must enroll at a participating German higher-education institution',
              'Can often be combined with other partial support up to thresholds',
            ],
          },
          confidence: 'medium',
          citations: ['S2'],
        },
        {
          id: 'sch-3',
          name: 'JN Tata Endowment for the Higher Education of Indians',
          provider: 'Tata Trusts (Outbound Indian Endowment)',
          awardSummary: 'Illustrative sample: Loan scholarship (repayable) + potential travel & gift grant',
          deadline: 'Discrepancy flagged — March 15 vs. March 31 in sample sources',
          eligibilityAssessment: {
            status: 'likely_eligible',
            notes:
              'Open to Indian graduates/final-year students pursuing postgraduate studies abroad, including Germany. Note: primary award is a low-interest loan scholarship rather than a pure grant.',
            criteria: [
              'Indian citizen with strong undergraduate academic record',
              'Applicable to recognized overseas Masters programs',
              'Requires interview stage for shortlisted candidates',
            ],
          },
          confidence: 'medium',
          citations: ['S4'],
        },
      ],
      conflictsSection: [
        {
          conflictId: 'c-1',
          scholarshipName: 'JN Tata Endowment for the Higher Education of Indians',
          field: 'deadline',
          description:
            'Sample internal knowledge base record lists a March 15 submission cutoff, whereas the sample web snippet mentions March 31 for the 2027 cycle.',
          positions: [
            {
              value: 'March 15 (Sample Internal KB)',
              sourceId: 'S4',
              sourceLabel: 'Internal KB Excerpt',
            },
            {
              value: 'March 31 (Sample Web Snippet)',
              sourceId: 'S3',
              sourceLabel: 'Web Summary',
            },
          ],
          resolutionNote:
            'Confirm the active cycle closing date directly on the official JN Tata Endowment portal before scheduling referee submissions.',
        },
      ],
      unansweredQuestions: [
        'Whether specific German state tuition rules (e.g., Baden-Württemberg non-EU tuition fee of 1,500 EUR/semester) are waived by DAAD full scholarships at target universities.',
        'Exact APS (Akademische Prüfstelle) India processing lead-time needed before scholarship acceptance letters.',
        'Updated 2027 blocked-account (Sperrkonto) minimum threshold if combining a partial 300 EUR/month Deutschlandstipendium.',
      ],
      warnings: [
        'Sample Data Notice: Figures, dates, and assessments above are illustrative UI sample data and have NOT been fetched from live portals.',
      ],
      disclaimer:
        'ScholarshipSaathi provides research assistance only and does not guarantee eligibility or scholarship award. Always verify details on official provider portals.',
    },
    citations: [
      {
        sourceId: 'S1',
        sourceType: 'web',
        title: '[Sample] DAAD Scholarships Database — Study Scholarships',
        url: 'https://www.daad.de/en/study-and-research-in-germany/scholarships/',
        snippet:
          'Sample excerpt: Study scholarships for graduates of all academic disciplines provide monthly payments to support postgraduate degrees in Germany.',
        retrievedAt: '2026-12-16T09:15:14.000Z',
      },
      {
        sourceId: 'S2',
        sourceType: 'web',
        title: '[Sample] Deutschlandstipendium — Federal Funding Information',
        url: 'https://www.deutschlandstipendium.de/',
        snippet:
          'Sample excerpt: Talented students receive 300 euros per month regardless of nationality or parental income, awarded by participating universities.',
        retrievedAt: '2026-12-16T09:15:17.000Z',
      },
      {
        sourceId: 'S3',
        sourceType: 'uploaded_document',
        title: '[Sample Uploaded PDF] europe-cs-funding-notes.pdf (Chunk 2)',
        documentId: 'doc-sample-1',
        chunkIndex: 2,
        snippet:
          'Sample excerpt: Note on APS certificate timeline for Indian applicants and March 31 cycle window referenced in student study guide.',
        retrievedAt: '2026-12-16T09:15:15.000Z',
      },
      {
        sourceId: 'S4',
        sourceType: 'internal_kb',
        title: '[Sample KB] Outbound Indian Postgraduate Endowments',
        documentId: 'kb-sample-104',
        chunkIndex: 0,
        snippet:
          'Sample excerpt: JN Tata Endowment awards loan scholarships to Indian nationals admitted to overseas graduate programs; historical cutoff listed as March 15.',
        retrievedAt: '2026-12-16T09:15:15.000Z',
      },
    ],
    followUps: [
      {
        id: 'fu-sample-1',
        question: 'Can DAAD Study Scholarship recipients also apply for Deutschlandstipendium?',
        answerSummary:
          'Sample guidance: Federal rules generally cap simultaneous public merit stipends above 300 EUR/month; verify double-funding rules with both DAAD and the host university scholarship office.',
        citations: ['S1', 'S2'],
        createdAt: '2026-12-16T09:20:00.000Z',
      },
    ],
  },
  {
    id: 'sample-session-uk-masters',
    isSampleData: true,
    title: 'UK Taught Masters Scholarships Without Work Experience',
    status: 'PARTIAL_FAILURE',
    planApproved: true,
    activeRunId: null,
    createdAt: '2026-12-14T14:20:00.000Z',
    updatedAt: '2026-12-14T14:23:10.000Z',
    originalQuestion:
      'Which UK scholarships for taught Masters degrees do not require two years of full-time work experience?',
    documentIds: [],
    researchPlan: {
      objective:
        'Identify UK postgraduate funding options open to fresh Computer Science graduates without multi-year work experience.',
      subQuestions: [
        {
          id: 'sq-uk-1',
          question:
            'Does the GREAT Scholarships or Commonwealth Shared Scholarship scheme waive work experience requirements?',
          sourceTargets: ['web'],
          searchQueries: ['GREAT Scholarships India work experience requirement'],
          enabled: true,
        },
        {
          id: 'sq-uk-2',
          question:
            'Which Russell Group universities offer automatic or application-based merit scholarships for CS MSc?',
          sourceTargets: ['web', 'documents'],
          searchQueries: ['UK Russell Group MSc computer science merit scholarship 2027'],
          enabled: true,
        },
      ],
    },
    agents: [
      {
        agentName: 'Planner',
        role: 'Decomposes question into verifiable sub-questions',
        status: 'completed',
        durationMs: 1420,
        summary: 'Created 2 sub-questions targeting UK schemes and university awards.',
      },
      {
        agentName: 'WebResearch',
        role: 'Queries official scholarship portals & web sources',
        status: 'completed',
        durationMs: 4120,
        summary: 'Found GREAT Scholarships & Chevening comparison criteria.',
      },
      {
        agentName: 'DocumentResearch',
        role: 'Searches uploaded PDFs and internal knowledge base',
        status: 'failed',
        durationMs: 3010,
        summary: 'Sample partial failure: Document index timed out; web branch preserved.',
      },
      {
        agentName: 'Verification',
        role: 'Cross-checks criteria, dates, and detects conflicts',
        status: 'completed',
        durationMs: 1950,
        summary: 'Verified web-only findings and marked doc-dependent claims incomplete.',
      },
      {
        agentName: 'Report',
        role: 'Synthesizes cited findings and open questions',
        status: 'completed',
        durationMs: 2100,
        summary: 'Generated partial report with explicit warning banner.',
      },
    ],
    traces: [
      {
        id: 'tr-201',
        runId: 'run-sample-2001',
        agentName: 'WebResearch',
        eventType: 'TOOL_RESULT',
        status: 'success',
        toolName: 'web_search',
        toolInput: { query: 'GREAT Scholarships India work experience requirement' },
        toolOutputSummary: {
          resultCount: 3,
          topTitles: ['British Council GREAT Scholarships — India'],
        },
        errorMessage: null,
        durationMs: 4120,
        timestamp: '2026-12-14T14:21:04.000Z',
      },
      {
        id: 'tr-202',
        runId: 'run-sample-2001',
        agentName: 'DocumentResearch',
        eventType: 'TOOL_ERROR',
        status: 'error',
        toolName: 'doc_retrieval',
        toolInput: { query: 'UK Russell Group MSc computer science merit scholarship 2027' },
        toolOutputSummary: null,
        errorMessage: 'Sample timeout: Document retrieval branch exceeded threshold.',
        durationMs: 3010,
        timestamp: '2026-12-14T14:21:07.000Z',
      },
    ],
    report: {
      title: 'UK Taught Masters Scholarships for Fresh Graduates (Partial Sample)',
      executiveSummary:
        'Sample partial report: Unlike Chevening (which strictly requires 2,800 hours / ~2 years of work experience), British Council GREAT Scholarships and several university-specific merit bursaries do not mandate prior full-time work experience. Note: The Document Research branch timed out in this sample run, so internal endowment notes were omitted.',
      scholarships: [
        {
          id: 'sch-uk-1',
          name: 'British Council GREAT Scholarships (India)',
          provider: 'British Council & Participating UK Universities',
          awardSummary: 'Illustrative sample: Minimum £10,000 toward one-year taught postgraduate tuition',
          deadline: 'University-specific deadlines between March and June',
          eligibilityAssessment: {
            status: 'likely_eligible',
            notes:
              'Focused on academic merit and motivation; does not impose Chevening-style 2-year employment threshold.',
            criteria: [
              'Citizen of an eligible country (India included)',
              'Undergraduate degree meeting target university MSc entry criteria',
            ],
          },
          confidence: 'medium',
          citations: ['S1'],
        },
        {
          id: 'sch-uk-2',
          name: 'Chevening Scholarships (Reference Exclusion)',
          provider: 'UK Foreign, Commonwealth & Development Office',
          awardSummary: 'Full tuition, stipend & flights (excluded due to experience rule)',
          deadline: 'Typically early November',
          eligibilityAssessment: {
            status: 'ineligible_indicator',
            notes:
              'Requires at least 2 years (2,800 hours) of documented work experience prior to application.',
            criteria: ['2,800+ hours of work experience (not met by fresh undergrad without prior work)'],
          },
          confidence: 'high',
          citations: ['S2'],
        },
      ],
      conflictsSection: [],
      unansweredQuestions: [
        'Document branch failed in this sample run — internal KB notes on Inlaks and Charles Wallace India Trust were not retrieved.',
        'Exact list of participating Computer Science UK universities for the 2027 GREAT cycle.',
      ],
      warnings: [
        'Partial Failure (Sample): DocumentResearch branch timed out. Results reflect WebResearch findings only.',
      ],
      disclaimer:
        'ScholarshipSaathi provides research assistance only and does not guarantee eligibility or scholarship award. Always verify details on official provider portals.',
    },
    citations: [
      {
        sourceId: 'S1',
        sourceType: 'web',
        title: '[Sample] Study UK — GREAT Scholarships Overview',
        url: 'https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships',
        snippet:
          'Sample excerpt: GREAT Scholarships offer £10,000 toward tuition fees for a wide range of one-year taught masters courses.',
        retrievedAt: '2026-12-14T14:21:04.000Z',
      },
      {
        sourceId: 'S2',
        sourceType: 'web',
        title: '[Sample] Chevening Work Experience Requirement',
        url: 'https://www.chevening.org/scholarships/who-can-apply/work-experience/',
        snippet:
          'Sample excerpt: Applicants must have at least two years (equivalent to 2,800 hours) of work experience.',
        retrievedAt: '2026-12-14T14:21:04.000Z',
      },
    ],
    followUps: [],
  },
  {
    id: 'sample-session-plan-ready',
    isSampleData: true,
    title: 'Singapore NUS & NTU Graduate Research Scholarships (2027)',
    status: 'PLAN_READY',
    planApproved: false,
    activeRunId: null,
    createdAt: '2026-12-17T17:05:00.000Z',
    updatedAt: '2026-12-17T17:05:20.000Z',
    originalQuestion:
      'What scholarships cover tuition and living costs for MSc or PhD in Computer Science at NUS and NTU Singapore?',
    documentIds: [],
    researchPlan: {
      objective:
        'Evaluate university-funded and government-backed graduate scholarship pathways at NUS and NTU Singapore for 2027 CS applicants.',
      subQuestions: [
        {
          id: 'sq-sg-1',
          question:
            'What are the eligibility criteria and service-bond terms for SINGA (Singapore International Graduate Award)?',
          sourceTargets: ['web'],
          searchQueries: ['SINGA scholarship computer science NUS NTU 2027'],
          enabled: true,
        },
        {
          id: 'sq-sg-2',
          question:
            'Are scholarships available for coursework-based MSc Computer Science programs at NUS/NTU, or only research-track degrees?',
          sourceTargets: ['web', 'documents'],
          searchQueries: ['NUS MSc Computer Science coursework scholarship international'],
          enabled: true,
        },
      ],
    },
    agents: [
      {
        agentName: 'Planner',
        role: 'Decomposes question into verifiable sub-questions',
        status: 'completed',
        durationMs: 1520,
        summary: 'Plan ready for review and approval before execution.',
      },
      {
        agentName: 'WebResearch',
        role: 'Queries official scholarship portals & web sources',
        status: 'pending',
        durationMs: null,
        summary: 'Awaiting plan approval.',
      },
      {
        agentName: 'DocumentResearch',
        role: 'Searches uploaded PDFs and internal knowledge base',
        status: 'pending',
        durationMs: null,
        summary: 'Awaiting plan approval.',
      },
      {
        agentName: 'Verification',
        role: 'Cross-checks criteria, dates, and detects conflicts',
        status: 'pending',
        durationMs: null,
        summary: 'Runs after research branches complete.',
      },
      {
        agentName: 'Report',
        role: 'Synthesizes cited findings and open questions',
        status: 'pending',
        durationMs: null,
        summary: 'Runs after verification completes.',
      },
    ],
    traces: [],
    report: null,
    citations: [],
    followUps: [],
  },
];


export const SAMPLE_SCHOLARSHIP_CATALOG = [
  // INDIA
  {
    id: 'in-001',
    name: '[SAMPLE] National Merit Excellence Award',
    provider: 'Demo Education Foundation',
    awardSummary: '₹50,000 per year (illustrative)',
    deadline: 'Sample deadline: 30 June 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative award for undergraduate students in India.',
      criteria: ['Indian student', 'Undergraduate programme', 'Strong academic record'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-002',
    name: '[SAMPLE] Future Engineers Scholarship',
    provider: 'Demo Engineering Trust',
    awardSummary: '₹75,000 per year (illustrative)',
    deadline: 'Sample deadline: 15 July 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative engineering scholarship.',
      criteria: ['Engineering student', 'Enrolled in an Indian institution'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-003',
    name: '[SAMPLE] Women in STEM Award',
    provider: 'Demo STEM Foundation',
    awardSummary: '₹60,000 per year (illustrative)',
    deadline: 'Sample deadline: 1 August 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative STEM education award.',
      criteria: ['Woman student', 'STEM programme', 'Academic merit'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-004',
    name: '[SAMPLE] Rural Talent Scholarship',
    provider: 'Demo Rural Education Trust',
    awardSummary: '₹40,000 per year (illustrative)',
    deadline: 'Sample deadline: 20 July 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative financial-access scholarship.',
      criteria: ['Rural background', 'Indian undergraduate student'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-005',
    name: '[SAMPLE] Digital Innovation Grant',
    provider: 'Demo Technology Council',
    awardSummary: '₹1,00,000 (illustrative)',
    deadline: 'Sample deadline: 10 September 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative technology grant.',
      criteria: ['Computer Science or IT', 'Technology project interest'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-006',
    name: '[SAMPLE] Undergraduate Research Award',
    provider: 'Demo Research Institute',
    awardSummary: '₹45,000 (illustrative)',
    deadline: 'Sample deadline: 15 August 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative research support.',
      criteria: ['Undergraduate student', 'Research proposal'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-007',
    name: '[SAMPLE] First Generation Learners Grant',
    provider: 'Demo Learning Foundation',
    awardSummary: '₹35,000 per year (illustrative)',
    deadline: 'Sample deadline: 25 July 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative educational access award.',
      criteria: ['First-generation college student', 'Indian institution'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-008',
    name: '[SAMPLE] Academic Achievement Fellowship',
    provider: 'Demo Scholars Council',
    awardSummary: '₹80,000 (illustrative)',
    deadline: 'Sample deadline: 5 September 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative merit-based fellowship.',
      criteria: ['Strong academic performance', 'Undergraduate student'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-009',
    name: '[SAMPLE] Data Science Student Grant',
    provider: 'Demo Data Foundation',
    awardSummary: '₹55,000 (illustrative)',
    deadline: 'Sample deadline: 12 August 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative award for data-focused studies.',
      criteria: ['Data Science or Statistics', 'Undergraduate student'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'in-010',
    name: '[SAMPLE] Community Leadership Scholarship',
    provider: 'Demo Community Trust',
    awardSummary: '₹30,000 (illustrative)',
    deadline: 'Sample deadline: 30 August 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative community contribution award.',
      criteria: ['Community involvement', 'Indian undergraduate student'],
    },
    confidence: 'low',
    citations: [],
  },

  // CANADA
  {
    id: 'ca-001',
    name: '[SAMPLE] Maple Leaf Excellence Award',
    provider: 'Demo Canadian University',
    awardSummary: 'CAD 5,000 (illustrative)',
    deadline: 'Sample deadline: 15 January 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative international student award.',
      criteria: ['International applicant', 'Academic merit'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-002',
    name: '[SAMPLE] Future Innovators Scholarship',
    provider: 'Demo Innovation Foundation',
    awardSummary: 'CAD 8,000 (illustrative)',
    deadline: 'Sample deadline: 1 February 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative STEM scholarship.',
      criteria: ['STEM student', 'Innovation interest'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-003',
    name: '[SAMPLE] Global Learners Award',
    provider: 'Demo Global Education Trust',
    awardSummary: 'CAD 10,000 (illustrative)',
    deadline: 'Sample deadline: 15 March 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative award for international students.',
      criteria: ['International applicant', 'Undergraduate or postgraduate'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-004',
    name: '[SAMPLE] Women in Technology Grant',
    provider: 'Demo Canadian Technology Foundation',
    awardSummary: 'CAD 6,000 (illustrative)',
    deadline: 'Sample deadline: 20 February 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative technology education grant.',
      criteria: ['Woman student', 'Technology programme'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-005',
    name: '[SAMPLE] Northern Research Scholarship',
    provider: 'Demo Research Council',
    awardSummary: 'CAD 12,000 (illustrative)',
    deadline: 'Sample deadline: 10 April 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative postgraduate research award.',
      criteria: ['Research-focused programme', 'Academic merit'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-006',
    name: '[SAMPLE] Computing Excellence Award',
    provider: 'Demo Computing Institute',
    awardSummary: 'CAD 4,500 (illustrative)',
    deadline: 'Sample deadline: 1 March 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative Computer Science award.',
      criteria: ['Computer Science student', 'Strong grades'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-007',
    name: '[SAMPLE] Community Impact Grant',
    provider: 'Demo Canadian Community Trust',
    awardSummary: 'CAD 3,500 (illustrative)',
    deadline: 'Sample deadline: 30 March 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative community impact award.',
      criteria: ['Community participation', 'Enrolled student'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-008',
    name: '[SAMPLE] Graduate Pathways Fellowship',
    provider: 'Demo Graduate Foundation',
    awardSummary: 'CAD 9,000 (illustrative)',
    deadline: 'Sample deadline: 15 April 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative postgraduate award.',
      criteria: ['Graduate applicant', 'Academic merit'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-009',
    name: '[SAMPLE] Digital Futures Scholarship',
    provider: 'Demo Digital Education Trust',
    awardSummary: 'CAD 5,500 (illustrative)',
    deadline: 'Sample deadline: 5 February 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative digital technology scholarship.',
      criteria: ['IT or Data Science student', 'International applicant'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'ca-010',
    name: '[SAMPLE] Academic Promise Award',
    provider: 'Demo Academic Foundation',
    awardSummary: 'CAD 7,000 (illustrative)',
    deadline: 'Sample deadline: 20 April 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative merit award.',
      criteria: ['Undergraduate student', 'Academic achievement'],
    },
    confidence: 'low',
    citations: [],
  },

  // UNITED KINGDOM
  {
    id: 'uk-001',
    name: '[SAMPLE] British Academic Excellence Award',
    provider: 'Demo UK University',
    awardSummary: 'GBP 3,000 (illustrative)',
    deadline: 'Sample deadline: 30 March 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative undergraduate merit award.',
      criteria: ['International student', 'Academic merit'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-002',
    name: '[SAMPLE] Future Leaders Scholarship',
    provider: 'Demo UK Education Trust',
    awardSummary: 'GBP 5,000 (illustrative)',
    deadline: 'Sample deadline: 15 April 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative leadership scholarship.',
      criteria: ['International applicant', 'Leadership experience'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-003',
    name: '[SAMPLE] UK STEM Talent Grant',
    provider: 'Demo STEM Council',
    awardSummary: 'GBP 4,000 (illustrative)',
    deadline: 'Sample deadline: 1 May 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative STEM education grant.',
      criteria: ['STEM programme', 'Academic merit'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-004',
    name: '[SAMPLE] Global Computing Award',
    provider: 'Demo Computing Foundation',
    awardSummary: 'GBP 6,000 (illustrative)',
    deadline: 'Sample deadline: 20 April 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative Computer Science scholarship.',
      criteria: ['Computer Science student', 'International applicant'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-005',
    name: '[SAMPLE] Emerging Researchers Grant',
    provider: 'Demo Research Foundation',
    awardSummary: 'GBP 7,500 (illustrative)',
    deadline: 'Sample deadline: 10 June 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative postgraduate research award.',
      criteria: ['Research interest', 'Postgraduate applicant'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-006',
    name: '[SAMPLE] International Student Achievement Award',
    provider: 'Demo UK University',
    awardSummary: 'GBP 2,500 (illustrative)',
    deadline: 'Sample deadline: 15 May 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative international student award.',
      criteria: ['International student', 'Academic performance'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-007',
    name: '[SAMPLE] Women in Computing Scholarship',
    provider: 'Demo UK Technology Trust',
    awardSummary: 'GBP 4,500 (illustrative)',
    deadline: 'Sample deadline: 30 April 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative computing education award.',
      criteria: ['Woman student', 'Computing programme'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-008',
    name: '[SAMPLE] Digital Transformation Fellowship',
    provider: 'Demo Digital Foundation',
    awardSummary: 'GBP 5,500 (illustrative)',
    deadline: 'Sample deadline: 1 June 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative digital technology fellowship.',
      criteria: ['Technology programme', 'Innovation interest'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-009',
    name: '[SAMPLE] Global Graduate Pathways Award',
    provider: 'Demo Graduate Trust',
    awardSummary: 'GBP 8,000 (illustrative)',
    deadline: 'Sample deadline: 15 June 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative postgraduate award.',
      criteria: ['International graduate applicant', 'Academic merit'],
    },
    confidence: 'low',
    citations: [],
  },
  {
    id: 'uk-010',
    name: '[SAMPLE] Community Leadership Bursary',
    provider: 'Demo Community Foundation',
    awardSummary: 'GBP 2,000 (illustrative)',
    deadline: 'Sample deadline: 25 May 2027',
    eligibilityAssessment: {
      status: 'likely_eligible',
      notes: 'Illustrative community leadership bursary.',
      criteria: ['Community involvement', 'UK university applicant'],
    },
    confidence: 'low',
    citations: [],
  },
];
