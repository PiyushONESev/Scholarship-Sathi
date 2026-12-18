import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  FileSearch,
  Globe2,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import Badge from '../components/ui/Badge';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Frame Your Question & Edit the Plan',
    description:
      'Enter a scholarship goal tailored to your academic profile. The Planner agent breaks it into sub-questions you can edit, toggle, or approve before any search runs.',
    icon: SlidersHorizontal,
  },
  {
    step: '02',
    title: 'Parallel Web & Document Investigation',
    description:
      'Specialized Web Research and Document Research agents gather findings concurrently from official scholarship portals and your uploaded guides.',
    icon: Globe2,
  },
  {
    step: '03',
    title: 'Cross-Check & Conflict Detection',
    description:
      'The Verification agent compares eligibility criteria and deadlines across sources, surfacing discrepancies instead of hiding uncertainty.',
    icon: AlertTriangle,
  },
  {
    step: '04',
    title: 'Cited Report & Open Questions',
    description:
      'Review an executive summary, scholarship eligibility notes, clickable source citations, and explicit unanswered gaps for final verification.',
    icon: BookOpenCheck,
  },
];

const CORE_FEATURES = [
  {
    title: 'Editable Research Plans',
    description:
      'Stay in control of every investigation. Refine sub-questions, select web or document sources, and approve the plan before execution.',
    icon: Workflow,
  },
  {
    title: 'Observable Agent Timeline',
    description:
      'Inspect what each agent did, when tools ran, search queries executed, and structured tool outputs in real time.',
    icon: Layers,
  },
  {
    title: 'Citation-Grounded Findings',
    description:
      'Every scholarship claim maps back to a retrieved source snippet or document excerpt—no invented amounts or fabricated links.',
    icon: FileSearch,
  },
  {
    title: 'Honest Conflict & Gap Reporting',
    description:
      'When two portals disagree on a deadline or stipend, ScholarshipSaathi flags both positions and lists open questions.',
    icon: ShieldCheck,
  },
];

export default function LandingPage() {
  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-navy-950 via-navy-900 to-navy-800 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #60a5fa 0%, transparent 45%), radial-gradient(circle at 80% 10%, #38bdf8 0%, transparent 40%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-medium text-blue-200">
                <Sparkles className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                Multi-Agent Scholarship Research Assistant
              </div>
              <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.1]">
                Research Scholarships With{' '}
                <span className="text-blue-300">Transparent AI Agents</span>,
                Not Guesswork.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                ScholarshipSaathi decomposes your funding question into an
                editable research plan, investigates web and document sources in
                parallel, flags conflicting deadlines, and delivers a
                citation-backed research brief.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-blue-500 sm:text-base"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/workspace"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/15 sm:text-base"
                >
                  Explore Workspace
                </Link>
                <Link
                  to="/results"
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-blue-200 hover:text-white"
                >
                  View Sample Report
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-300" aria-hidden="true" />
                  Human-in-the-loop plan editing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-300" aria-hidden="true" />
                  Source-linked citations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-300" aria-hidden="true" />
                  No auto-apply or fabricated guarantees
                </span>
              </div>
            </div>

            {/* Hero Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/98 p-5 text-slate-900 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                      Illustrative Workflow Preview
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-navy-900">
                      MS Computer Science — Germany (2027)
                    </p>
                  </div>
                  <Badge tone="sample">Sample UI</Badge>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      name: 'Planner Agent',
                      detail: '3 editable sub-questions ready',
                      status: 'Completed',
                      tone: 'success',
                    },
                    {
                      name: 'Web & Doc Research',
                      detail: 'Parallel query across DAAD & PDFs',
                      status: 'Completed',
                      tone: 'success',
                    },
                    {
                      name: 'Verification Agent',
                      detail: '1 deadline conflict flagged for review',
                      status: 'Flagged',
                      tone: 'warning',
                    },
                    {
                      name: 'Report Synthesizer',
                      detail: 'Structured findings + [S1]–[S4] citations',
                      status: 'Ready',
                      tone: 'blue',
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-semibold text-navy-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-600">{item.detail}</p>
                      </div>
                      <Badge tone={item.tone}>{item.status}</Badge>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl bg-blue-50/80 px-3.5 py-2.5 text-xs text-navy-800 border border-blue-100">
                  Preview uses clearly labeled sample data until connected to the
                  live backend API.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <Badge tone="blue">How It Works</Badge>
          <h2 className="mt-3 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            An Observable, Four-Stage Research Pipeline
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Instead of an opaque chat reply, ScholarshipSaathi guides your
            query through structured planning, multi-source retrieval,
            verification, and synthesis.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map(({ step, title, description, icon: Icon }) => (
            <Card key={step} hover className="flex flex-col">
              <CardContent className="flex flex-1 flex-col">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-display text-xs font-bold tracking-wider text-slate-400">
                    STEP {step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-navy-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Main Features */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <Badge tone="navy">Core Capabilities</Badge>
              <h2 className="mt-3 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
                Built for Rigorous Scholarship Investigation
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Designed around verification, profile awareness, and honest
                uncertainty handling.
              </p>
            </div>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              Configure Student Profile
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {CORE_FEATURES.map(({ title, description, icon: Icon }) => (
              <Card key={title} className="bg-slate-50/50">
                <CardContent className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-blue-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-navy-900">
                      {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-navy-900 px-6 py-10 text-white shadow-lg sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Ready to Start Your Scholarship Investigation?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-200 sm:text-base">
              Open the Research Dashboard to formulate your question, customize
              the agent plan, and inspect cited scholarship findings.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500"
          >
            Get Started
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
