import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SampleDataBanner,
} from '../components/ui/StateDisplay';
import ConflictsPanel from '../components/results/ConflictsPanel';
import CitationsPanel from '../components/results/CitationsPanel';
import sessionStore from '../services/sessionStore';
import { getEligibilityMeta, getStatusMeta } from '../utils/formatters';

function getConfidenceTone(confidence) {
  if (confidence === 'high') return 'success';
  if (confidence === 'medium') return 'blue';
  return 'neutral';
}

export default function ResultsPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [sessionsList, setSessionsList] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCitationId, setActiveCitationId] = useState(null);

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listRes, detailRes] = await Promise.all([
        sessionStore.listSessions(),
        sessionStore.getSession(sessionId),
      ]);
      setSessionsList(listRes.sessions || []);
      setSession(detailRes.session || null);
    } catch (err) {
      setError(err?.message || 'Unable to load scholarship research results.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleSelectCitation = (sourceId) => {
    setActiveCitationId(sourceId);
    const el = document.getElementById(`citation-${sourceId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <LoadingState
          title="Loading research results..."
          description="Assembling executive summary, scholarship findings, and citations."
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorState
          title="Could not load results"
          message={error}
          onRetry={loadResults}
        />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <EmptyState
          icon={FileCheck2}
          title="No research report found"
          description="Choose a completed session or start a new scholarship investigation from the dashboard."
          actionLabel="Back to Dashboard"
          onAction={() => navigate('/dashboard')}
        />
      </div>
    );
  }

  const report = session.report;
  const statusMeta = getStatusMeta(session.status);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {session.isSampleData && <SampleDataBanner className="mb-6" />}

      {/* Header */}
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">Research Results</Badge>
              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>
              {session.isSampleData && (
                <Badge tone="sample">Sample UI Data</Badge>
              )}
            </div>
            <h1 className="mt-2.5 font-display text-xl font-bold text-navy-900 sm:text-2xl">
              {report?.title || session.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Question: {session.originalQuestion}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {sessionsList.length > 0 && (
              <div>
                <label htmlFor="results-session-select" className="sr-only">
                  Switch research report
                </label>
                <select
                  id="results-session-select"
                  value={session.id}
                  onChange={(e) => navigate(`/results/${e.target.value}`)}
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

            <Link
              to={`/workspace/${session.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              <Workflow className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
              Open Workspace
            </Link>
          </div>
        </CardContent>
      </Card>

      {!report ? (
        <EmptyState
          icon={Workflow}
          title="Research report not generated yet"
          description="This session is still in the planning stage. Review and approve the plan in the Research Workspace to generate findings."
          actionLabel="Go to Workspace"
          onAction={() => navigate(`/workspace/${session.id}`)}
        />
      ) : (
        <div className="space-y-6">
          {/* Partial warnings if any */}
          {report.warnings?.length > 0 && (
            <div
              role="note"
              className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <ul className="space-y-1">
                {report.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Executive Summary */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-navy-900">
                  Executive Summary
                </h2>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
                {report.executiveSummary}
              </p>
              {report.disclaimer && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
                  {report.disclaimer}
                </p>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Column: Scholarship Findings & Eligibility */}
            <div className="space-y-6 lg:col-span-7">
              <Card>
                <CardHeader className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-blue-600" aria-hidden="true" />
                    <h2 className="text-base font-bold text-navy-900">
                      Scholarship Findings & Eligibility
                    </h2>
                  </div>
                  <Badge tone="navy">
                    {report.scholarships?.length || 0} Findings
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!report.scholarships || report.scholarships.length === 0 ? (
                    <EmptyState
                      icon={Award}
                      title="No scholarship entries returned"
                      description="Try broadening your research plan sub-questions in the workspace."
                    />
                  ) : (
                    report.scholarships.map((sch, idx) => {
                      const eligMeta = getEligibilityMeta(
                        sch.eligibilityAssessment?.status
                      );
                      return (
                        <article
                          key={sch.id || idx}
                          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="text-base font-bold text-navy-900">
                                {sch.name}
                              </h3>
                              {sch.provider && (
                                <p className="text-xs font-medium text-slate-500">
                                  {sch.provider}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone={eligMeta.tone} dot>
                                {eligMeta.label}
                              </Badge>
                              {sch.confidence && (
                                <Badge tone={getConfidenceTone(sch.confidence)}>
                                  {sch.confidence} confidence
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Award Summary
                              </span>
                              <p className="mt-1 text-xs font-medium text-navy-900 leading-relaxed">
                                {sch.awardSummary}
                              </p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                Deadline Window
                              </span>
                              <p className="mt-1 text-xs font-medium text-navy-900 leading-relaxed">
                                {sch.deadline || 'Verify on official portal'}
                              </p>
                            </div>
                          </div>

                          {/* Eligibility Information */}
                          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                              <ShieldCheck
                                className="h-4 w-4 text-blue-700"
                                aria-hidden="true"
                              />
                              Eligibility Information
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-700">
                              {sch.eligibilityAssessment?.notes}
                            </p>
                            {sch.eligibilityAssessment?.criteria?.length > 0 && (
                              <ul className="mt-2.5 space-y-1">
                                {sch.eligibilityAssessment.criteria.map(
                                  (criterion, cIdx) => (
                                    <li
                                      key={cIdx}
                                      className="flex items-start gap-2 text-xs text-slate-700"
                                    >
                                      <CheckCircle2
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600"
                                        aria-hidden="true"
                                      />
                                      <span>{criterion}</span>
                                    </li>
                                  )
                                )}
                              </ul>
                            )}
                          </div>

                          {sch.citations?.length > 0 && (
                            <div className="mt-3.5 flex flex-wrap items-center gap-2">
                              <span className="text-xs font-medium text-slate-500">
                                Citations:
                              </span>
                              {sch.citations.map((cid) => (
                                <button
                                  key={cid}
                                  type="button"
                                  onClick={() => handleSelectCitation(cid)}
                                  className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
                                >
                                  [{cid}]
                                </button>
                              ))}
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              {/* Conflicting Information */}
              <ConflictsPanel
                conflicts={report.conflictsSection || []}
                onSelectCitation={handleSelectCitation}
              />
            </div>

            {/* Right Column: Open Questions & Source Citations */}
            <div className="space-y-6 lg:col-span-5">
              {/* Open Questions */}
              <Card>
                <CardHeader className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HelpCircle
                      className="h-4 w-4 text-blue-600"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-bold text-navy-900">
                      Open Questions & Gaps
                    </h2>
                  </div>
                  <Badge tone="neutral">
                    {report.unansweredQuestions?.length || 0} Items
                  </Badge>
                </CardHeader>
                <CardContent>
                  {!report.unansweredQuestions ||
                  report.unansweredQuestions.length === 0 ? (
                    <EmptyState
                      icon={HelpCircle}
                      title="No open questions listed"
                      description="All planned sub-questions returned sufficient context."
                    />
                  ) : (
                    <ul className="space-y-2.5">
                      {report.unansweredQuestions.map((oq, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[10px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <span>{oq}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* Source Citations */}
              <CitationsPanel
                citations={session.citations || []}
                activeCitationId={activeCitationId}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
