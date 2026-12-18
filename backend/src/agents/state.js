import { Annotation } from '@langchain/langgraph';

const concatArray = (left = [], right = []) => [...left, ...right];

export const ResearchState = Annotation.Root({
  sessionId: Annotation({ reducer: (_l, r) => r, default: () => '' }),
  userId: Annotation({ reducer: (_l, r) => r, default: () => '' }),
  runId: Annotation({ reducer: (_l, r) => r, default: () => '' }),
  mode: Annotation({ reducer: (_l, r) => r, default: () => 'execute_research' }),
  userProfile: Annotation({ reducer: (_l, r) => r, default: () => ({}) }),
  documentIds: Annotation({ reducer: (_l, r) => r, default: () => [] }),

  originalQuestion: Annotation({ reducer: (_l, r) => r, default: () => '' }),
  followUpQuestion: Annotation({ reducer: (_l, r) => r, default: () => null }),

  researchPlan: Annotation({
    reducer: (_l, r) => r,
    default: () => ({ objective: '', subQuestions: [] })
  }),

  webFindings: Annotation({ reducer: concatArray, default: () => [] }),
  docFindings: Annotation({ reducer: concatArray, default: () => [] }),
  citations: Annotation({ reducer: concatArray, default: () => [] }),

  verifiedFindings: Annotation({ reducer: (_l, r) => r, default: () => [] }),
  conflicts: Annotation({ reducer: (_l, r) => r, default: () => [] }),
  unansweredQuestions: Annotation({ reducer: concatArray, default: () => [] }),

  finalReport: Annotation({ reducer: (_l, r) => r, default: () => null }),
  errors: Annotation({ reducer: concatArray, default: () => [] })
});
