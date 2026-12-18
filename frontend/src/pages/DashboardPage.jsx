import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FileText,
  GraduationCap,
  History,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  Workflow,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SampleDataBanner,
} from '../components/ui/StateDisplay';
import { QUICK_RESEARCH_SUGGESTIONS } from '../data/sampleResearchData';
import sessionStore from '../services/sessionStore';
import profileService from '../services/profileService';
import healthService from '../services/healthService';
import { formatDateTime, getStatusMeta } from '../utils/formatters';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [inputError, setInputError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [dataSource, setDataSource] = useState('sample');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [profile, setProfile] = useState(null);
  const [healthState, setHealthState] = useState({
    status: 'loading', // 'loading' | 'connected' | 'error'
    message: 'Checking backend...',
  });

  const checkBackendHealth = async () => {
    setHealthState({ status: 'loading', message: 'Checking backend...' });
    try {
      const data = await healthService.checkHealth();
      setHealthState({
        status: 'connected',
        message: `Backend connected (${data?.status || 'ok'})`,
      });
    } catch (err) {
      setHealthState({
        status: 'error',
        message: err?.message || 'Backend offline — using sample data',
      });
    }
  };

  const loadDashboardData = async () => {
    setLoadingHistory(true);
    setHistoryError('');
    try {
      const [sessionRes, profileRes] = await Promise.all([
        sessionStore.listSessions(),
        profileService.getProfile(),
      ]);
      setSessions(sessionRes.sessions || []);
      setDataSource(sessionRes.source || 'sample');
      setProfile(profileRes.profile || null);
    } catch (err) {
      setHistoryError(
        err?.message || 'Unable to load recent research sessions.'
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    checkBackendHealth();
  }, []);

  const handleSubmitQuestion = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 10) {
      setInputError(
        'Please enter at least 10 characters describing the scholarship question you want researched.'
      );
      return;
    }

    setInputError('');
    setSubmitting(true);
    try {
      const res = await sessionStore.createSessionPlan(trimmed);
      if (res?.session?.id) {
        navigate(`/workspace/${res.session.id}`);
      }
    } catch (err) {
      setInputError(
        err?.message || 'Could not generate a research plan. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUseSuggestion = (suggestionQuestion) => {
    setQuestion(suggestionQuestion);
    setInputError('');
  };

  const handleResetSampleHistory = () => {
    const fresh = sessionStore.resetSampleSessions();
    setSessions(fresh);
    setStatusFilter('ALL');
  };

  const filteredSessions =
    statusFilter === 'ALL'
      ? sessions
      : sessions.filter((s) => s.status === statusFilter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Sample Data Banner */}
      {dataSource === 'sample' && <SampleDataBanner className="mb-6" />}

      {/* Welcome Section */}
      <section className="mb-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">Research Dashboard</Badge>
            {dataSource === 'sample' && (
              <Badge tone="sample" dot>
                Sample Preview Mode
              </Badge>
            )}
            <button
              type="button"
              onClick={checkBackendHealth}
              title={healthState.message}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  healthState.status === 'connected'
                    ? 'bg-emerald-600'
                    : healthState.status === 'loading'
                    ? 'bg-blue-500 animate-pulse'
                    : 'bg-amber-500'
                }`}
              />
              {healthState.status === 'connected'
                ? 'API Connected'
                : healthState.status === 'loading'
                ? 'Checking API...'
                : 'API Offline'}
            </button>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Welcome back{profile?.fullName ? `, ${profile.fullName.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
            Start a new multi-agent scholarship investigation, review editable
            research plans, or reopen past findings.
          </p>
        </div>

        {profile && (
          <div className="flex flex-col gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3.5 sm:min-w-[290px]">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-navy-800">
                <UserCheck className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                Active Profile Context
              </span>
              <Link
                to="/profile"
                className="text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                Edit Profile
              </Link>
            </div>
            <p className="text-sm font-semibold text-navy-900">
              {profile.fieldOfStudy} · {profile.targetDegree}
            </p>
            <p className="text-xs text-slate-600">
              {profile.country} · Target Intake {profile.targetYear} ·{' '}
              {profile.gpaOrPercentage}
            </p>
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Question Input & Quick Suggestions */}
        <div className="space-y-6 lg:col-span-7">
          {/* Research Question Input */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-blue-200">
                  <Search className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-navy-900">
                    New Scholarship Research Question
                  </h2>
                  <p className="text-xs text-slate-500">
                    Phase 1 creates an editable research plan before running agents.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitQuestion} noValidate>
                <label
                  htmlFor="research-question-input"
                  className="block text-sm font-medium text-navy-900"
                >
                  What scholarships or funding rules would you like to investigate?
                </label>
                <textarea
                  id="research-question-input"
                  rows={4}
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    if (inputError) setInputError('');
                  }}
                  placeholder="e.g., Which merit-based scholarships can an Indian Computer Science undergrad apply to for a Masters in Germany in 2027?"
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />

                {inputError && (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                    {inputError}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Minimum 10 characters · Uses your Student Profile context
                  </span>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                  >
                    Generate Research Plan
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Quick Research Suggestions */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-navy-900">
                  Quick Research Suggestions
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Click any sample prompt to load it into the research box above.
              </p>
            </CardHeader>
            <CardContent className="grid gap-3.5 sm:grid-cols-2">
              {QUICK_RESEARCH_SUGGESTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleUseSuggestion(item.question)}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left transition-all hover:border-blue-300 hover:bg-blue-50/50 cursor-pointer"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                      {item.category}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-navy-900 group-hover:text-blue-800">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.question}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Recent Research History */}
        <div className="lg:col-span-5">
          <Card className="h-full">
            <CardHeader className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  <h2 className="text-base font-bold text-navy-900">
                    Recent Research History
                  </h2>
                </div>
                {dataSource === 'sample' && (
                  <button
                    type="button"
                    onClick={handleResetSampleHistory}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-navy-900 cursor-pointer"
                    title="Restore default sample sessions"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset Sample
                  </button>
                )}
              </div>

              {/* Filter pills */}
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter sessions by status">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'COMPLETED', label: 'Completed' },
                  { key: 'PARTIAL_FAILURE', label: 'Partial' },
                  { key: 'PLAN_READY', label: 'Plan Ready' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-navy-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="space-y-3.5">
              {loadingHistory ? (
                <LoadingState
                  title="Loading research history..."
                  description="Fetching your saved scholarship investigations."
                />
              ) : historyError ? (
                <ErrorState
                  title="Could not load history"
                  message={historyError}
                  onRetry={loadDashboardData}
                />
              ) : filteredSessions.length === 0 ? (
                <EmptyState
                  icon={GraduationCap}
                  title="No matching research sessions"
                  description={
                    statusFilter === 'ALL'
                      ? 'Submit a scholarship question on the left to start your first research session.'
                      : 'No sessions match the selected status filter.'
                  }
                  actionLabel={statusFilter !== 'ALL' ? 'Show All Sessions' : undefined}
                  onAction={
                    statusFilter !== 'ALL'
                      ? () => setStatusFilter('ALL')
                      : undefined
                  }
                />
              ) : (
                filteredSessions.map((session) => {
                  const statusMeta = getStatusMeta(session.status);
                  const hasReport =
                    session.status === 'COMPLETED' ||
                    session.status === 'PARTIAL_FAILURE';

                  return (
                    <div
                      key={session.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-200"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <Badge tone={statusMeta.tone} dot>
                          {statusMeta.label}
                        </Badge>
                        {session.isSampleData && (
                          <Badge tone="sample">Sample Data</Badge>
                        )}
                      </div>

                      <h3 className="mt-2.5 text-sm font-bold text-navy-900 leading-snug">
                        {session.title}
                      </h3>

                      <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Updated {formatDateTime(session.updatedAt || session.createdAt)}</span>
                      </div>

                      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        <Link
                          to={`/workspace/${session.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100"
                        >
                          <Workflow className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                          Workspace
                        </Link>
                        {hasReport && (
                          <Link
                            to={`/results/${session.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 border border-blue-200 hover:bg-blue-100"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            View Results
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
