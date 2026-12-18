import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, FileCheck2, HelpCircle, Workflow } from 'lucide-react';
import Badge from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SampleDataBanner,
} from '../components/ui/StateDisplay';
import ResearchPlanEditor from '../components/workspace/ResearchPlanEditor';
import AgentTimeline from '../components/workspace/AgentTimeline';
import sessionStore from '../services/sessionStore';
import researchService from '../services/researchService';
import { formatDateTime, getStatusMeta } from '../utils/formatters';

export default function WorkspacePage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [sessionsList, setSessionsList] = useState([]);
  const [session, setSession] = useState(null);
  const [editablePlan, setEditablePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    setActionMessage('');
    try {
      const [listRes, detailRes] = await Promise.all([
        sessionStore.listSessions(),
        sessionStore.getSession(sessionId),
      ]);
      setSessionsList(listRes.sessions || []);
      if (!detailRes.session) {
        setSession(null);
        setEditablePlan(null);
      } else {
        setSession(detailRes.session);
        setEditablePlan(detailRes.session.researchPlan);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load the research workspace.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleSavePlan = async () => {
    if (!session || !editablePlan) return;
    setSaving(true);
    setActionMessage('');
    try {
      if (!session.isSampleData) {
        await researchService.updatePlan(session.id, {
          objective: editablePlan.objective,
          subQuestions: editablePlan.subQuestions,
          approve: false,
        });
      }
      const updated = {
        ...session,
        status: 'PLAN_READY',
        planApproved: false,
        researchPlan: editablePlan,
        updatedAt: new Date().toISOString(),
      };
      if (session.isSampleData) {
        await sessionStore.saveSampleSession(updated);
      }
      setSession(updated);
      setActionMessage(
        'Research plan saved. Review and approve the plan before executing.'
      );
    } catch (err) {
      setError(err?.message || 'Failed to save research plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleApprovePlan = async () => {
    if (!session || !editablePlan) return;
    setSaving(true);
    setActionMessage('');
    try {
      if (!session.isSampleData) {
        await researchService.updatePlan(session.id, {
          objective: editablePlan.objective,
          subQuestions: editablePlan.subQuestions,
          approve: true,
        });
      }
      const updated = {
        ...session,
        status: 'PLAN_APPROVED',
        planApproved: true,
        researchPlan: editablePlan,
        updatedAt: new Date().toISOString(),
      };
      if (session.isSampleData) {
        await sessionStore.saveSampleSession(updated);
      }
      setSession(updated);
      setActionMessage(
        'Plan approved. You can now launch the research pipeline.'
      );
    } catch (err) {
      setError(err?.message || 'Failed to approve research plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleExecute = async () => {
    if (!session) return;
    setExecuting(true);
    setActionMessage('');

    try {
      if (!session.isSampleData) {
        await researchService.executeResearch(session.id);
        await loadWorkspace();
        setActionMessage('Live multi-agent execution started.');
        return;
      }

      // Clearly labeled sample simulation for UI preview
      const now = new Date().toISOString();
      const enabledCount = (editablePlan?.subQuestions || []).filter(
        (q) => q.enabled
      ).length;

      const simulatedTraces = [
        {
          id: `tr-sim-${Date.now()}-1`,
          runId: 'run-sample-preview',
          agentName: 'WebResearch',
          eventType: 'TOOL_RESULT',
          status: 'success',
          toolName: 'web_search',
          toolInput: {
            queries: (editablePlan?.subQuestions || [])
              .filter((q) => q.enabled)
              .flatMap((q) => q.searchQueries || [])
              .slice(0, 3),
          },
          toolOutputSummary: {
            note: 'Sample UI simulation only — connect backend for live web results.',
            matchedSubQuestions: enabledCount,
          },
          errorMessage: null,
          durationMs: 1240,
          timestamp: now,
        },
        {
          id: `tr-sim-${Date.now()}-2`,
          runId: 'run-sample-preview',
          agentName: 'Verification',
          eventType: 'AGENT_COMPLETED',
          status: 'success',
          toolName: 'claim_verifier',
          toolInput: { enabledSubQuestions: enabledCount },
          toolOutputSummary: {
            note: 'Sample verification completed for UI demonstration.',
          },
          errorMessage: null,
          durationMs: 920,
          timestamp: now,
        },
      ];

      const simulatedSession = {
        ...session,
        status: 'COMPLETED',
        planApproved: true,
        researchPlan: editablePlan,
        updatedAt: now,
        agents: [
          {
            agentName: 'Planner',
            role: 'Decomposes question into verifiable sub-questions',
            status: 'completed',
            durationMs: 1120,
            summary: `Approved ${enabledCount} active sub-questions.`,
          },
          {
            agentName: 'WebResearch',
            role: 'Queries official scholarship portals & web sources',
            status: 'completed',
            durationMs: 1240,
            summary: 'Sample UI preview completed web query simulation.',
          },
          {
            agentName: 'DocumentResearch',
            role: 'Searches uploaded PDFs and internal knowledge base',
            status: 'completed',
            durationMs: 780,
            summary: 'Sample UI preview checked local KB placeholders.',
          },
          {
            agentName: 'Verification',
            role: 'Cross-checks criteria, dates, and detects conflicts',
            status: 'completed',
            durationMs: 920,
            summary: 'Sample verification step completed.',
          },
          {
            agentName: 'Report',
            role: 'Synthesizes cited findings and open questions',
            status: 'completed',
            durationMs: 840,
            summary: 'Sample report preview ready in Results.',
          },
        ],
        traces: simulatedTraces,
        report: session.report || {
          title: `Sample Preview Report: ${session.title}`,
          executiveSummary:
            'This is an illustrative sample report generated in UI preview mode after running your edited plan. Connect the ScholarshipSaathi backend server to run real Gemini + LangGraph agents and retrieve live scholarship citations.',
          scholarships: [
            {
              id: 'sch-sim-1',
              name: 'Sample Merit Scholarship Placeholder',
              provider: 'Illustrative Provider (Sample Data)',
              awardSummary: 'Sample UI entry — verify live programs via backend',
              deadline: 'Verify official portal deadline',
              eligibilityAssessment: {
                status: 'insufficient_info',
                notes:
                  'Generated in frontend sample preview mode. Connect the backend API to retrieve real eligibility rules.',
                criteria: [
                  'Requires live backend execution for verified criteria',
                ],
              },
              confidence: 'low',
              citations: ['S1'],
            },
          ],
          conflictsSection: [],
          unansweredQuestions: [
            'Live web and document retrieval requires connecting the ScholarshipSaathi backend.',
            ...((editablePlan?.subQuestions || [])
              .filter((q) => q.enabled)
              .map((q) => `Pending live verification: ${q.question}`)),
          ],
          warnings: [
            'Sample UI Preview: This output was simulated locally without a live backend connection.',
          ],
          disclaimer:
            'ScholarshipSaathi provides research assistance only and does not guarantee eligibility or scholarship award.',
        },
        citations:
          session.citations?.length > 0
            ? session.citations
            : [
                {
                  sourceId: 'S1',
                  sourceType: 'internal_kb',
                  title: '[Sample Placeholder] Frontend Preview Citation',
                  documentId: 'sample-preview',
                  chunkIndex: 0,
                  snippet:
                    'Illustrative placeholder citation produced in frontend-only preview mode.',
                  retrievedAt: now,
                },
              ],
      };

      await sessionStore.saveSampleSession(simulatedSession);
      setSession(simulatedSession);
      setActionMessage(
        'Sample preview run finished. You can inspect the traces below or open Results.'
      );
    } catch (err) {
      setError(err?.message || 'Execution failed.');
    } finally {
      setExecuting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <LoadingState
          title="Loading research workspace..."
          description="Preparing the editable plan and agent execution timeline."
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorState
          title="Workspace Error"
          message={error}
          onRetry={loadWorkspace}
        />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <EmptyState
          icon={Workflow}
          title="Research session not found"
          description="Select an existing session or start a new scholarship question from the Research Dashboard."
          actionLabel="Go to Dashboard"
          onAction={() => navigate('/dashboard')}
        />
      </div>
    );
  }

  const statusMeta = getStatusMeta(session.status);
  const canViewResults =
    session.status === 'COMPLETED' || session.status === 'PARTIAL_FAILURE';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {session.isSampleData && <SampleDataBanner className="mb-6" />}

      {/* Session Header */}
      <Card className="mb-6">
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">Research Workspace</Badge>
                <Badge tone={statusMeta.tone} dot>
                  {statusMeta.label}
                </Badge>
                {session.isSampleData && (
                  <Badge tone="sample">Sample UI Data</Badge>
                )}
              </div>
              <h1 className="font-display text-xl font-bold text-navy-900 sm:text-2xl">
                {session.title}
              </h1>
              <p className="text-xs text-slate-500">
                Last updated {formatDateTime(session.updatedAt || session.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {sessionsList.length > 0 && (
                <div>
                  <label htmlFor="workspace-session-select" className="sr-only">
                    Switch research session
                  </label>
                  <select
                    id="workspace-session-select"
                    value={session.id}
                    onChange={(e) => navigate(`/workspace/${e.target.value}`)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-navy-900 focus:border-blue-600 focus:outline-none"
                  >
                    {sessionsList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {canViewResults && (
                <Link
                  to={`/results/${session.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  View Results
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Research Question Box */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-800">
              <HelpCircle
                className="h-3.5 w-3.5 text-blue-700"
                aria-hidden="true"
              />
              Original Research Question
            </div>
            <p className="mt-1 text-sm font-medium text-navy-900">
              {session.originalQuestion}
            </p>
          </div>

          {actionMessage && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
            >
              {actionMessage}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Split Workspace: Plan Editor + Agent Timeline */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ResearchPlanEditor
            plan={editablePlan}
            sessionStatus={session.status}
            planApproved={session.planApproved}
            isSampleData={session.isSampleData}
            saving={saving}
            executing={executing}
            onPlanChange={setEditablePlan}
            onSavePlan={handleSavePlan}
            onApprovePlan={handleApprovePlan}
            onExecute={handleExecute}
          />
        </div>

        <div className="lg:col-span-6">
          <AgentTimeline
            agents={session.agents || []}
            traces={session.traces || []}
          />
        </div>
      </div>
    </div>
  );
}
