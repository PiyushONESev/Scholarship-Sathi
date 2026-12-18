import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  Loader2,
  Terminal,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import Badge from '../ui/Badge';
import { EmptyState } from '../ui/StateDisplay';
import { formatDateTime, formatDurationMs } from '../../utils/formatters';

function getAgentBadge(status) {
  switch (status) {
    case 'completed':
    case 'success':
      return { label: 'Completed', tone: 'success', icon: CheckCircle2 };
    case 'running':
      return { label: 'Running', tone: 'blue', icon: Loader2 };
    case 'failed':
    case 'error':
      return { label: 'Failed', tone: 'error', icon: XCircle };
    default:
      return { label: 'Pending', tone: 'neutral', icon: Clock };
  }
}

export default function AgentTimeline({ agents = [], traces = [] }) {
  const [expandedTraceId, setExpandedTraceId] = useState(traces[0]?.id || null);

  return (
    <div className="space-y-6">
      {/* Individual Agent Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-navy-900">
              Individual Agent Status
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Pipeline stages from plan decomposition through verification and
            report generation.
          </p>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {agents.length === 0 ? (
            <EmptyState
              icon={Cpu}
              title="No agent statuses available"
              description="Agent statuses appear once a research session is initialized."
            />
          ) : (
            agents.map((agent, index) => {
              const meta = getAgentBadge(agent.status);
              const StatusIcon = meta.icon;
              return (
                <div
                  key={agent.agentName || index}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        agent.status === 'failed'
                          ? 'bg-red-100 text-red-700'
                          : agent.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : agent.status === 'running'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      <StatusIcon
                        className={`h-4 w-4 ${
                          agent.status === 'running' ? 'animate-spin' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-navy-900">
                          {agent.agentName}
                        </span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>
                      {agent.role && (
                        <p className="text-xs text-slate-500">{agent.role}</p>
                      )}
                      {agent.summary && (
                        <p className="mt-1 text-xs text-slate-700">
                          {agent.summary}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs font-medium text-slate-500">
                    {formatDurationMs(agent.durationMs)}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Agent Execution Timeline & Tool Execution Details */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-navy-900">
                Agent Execution Timeline & Tool Details
              </h2>
            </div>
            <Badge tone="neutral">{traces.length} Events</Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Inspect chronological tool calls, query inputs, result counts, and
            any recoverable tool errors.
          </p>
        </CardHeader>

        <CardContent>
          {traces.length === 0 ? (
            <EmptyState
              icon={Terminal}
              title="No execution traces recorded yet"
              description="Approve the research plan and run the pipeline to inspect agent tool calls and timing."
            />
          ) : (
            <ol className="relative space-y-3 border-l-2 border-slate-200 pl-4">
              {traces.map((trace) => {
                const isExpanded = expandedTraceId === trace.id;
                const badgeMeta = getAgentBadge(trace.status);
                const isError = trace.status === 'error';

                return (
                  <li key={trace.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[21px] top-3 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                        isError
                          ? 'bg-red-600'
                          : trace.status === 'running'
                          ? 'bg-blue-600'
                          : 'bg-emerald-600'
                      }`}
                    />

                    <div className="rounded-xl border border-slate-200 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTraceId(isExpanded ? null : trace.id)
                        }
                        aria-expanded={isExpanded}
                        className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50/70 rounded-xl cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-navy-900">
                              {trace.agentName}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                              {trace.toolName || trace.eventType}
                            </span>
                            <Badge tone={badgeMeta.tone}>
                              {trace.eventType || badgeMeta.label}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500">
                            {formatDateTime(trace.timestamp)} · Duration:{' '}
                            {formatDurationMs(trace.durationMs)}
                          </p>
                        </div>
                        <span className="mt-1 text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs rounded-b-xl">
                          {trace.toolInput && (
                            <div>
                              <p className="font-semibold text-navy-800">
                                Tool Input
                              </p>
                              <pre className="mt-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-slate-700">
                                {JSON.stringify(trace.toolInput, null, 2)}
                              </pre>
                            </div>
                          )}

                          {trace.toolOutputSummary && (
                            <div>
                              <p className="font-semibold text-navy-800">
                                Tool Output Summary
                              </p>
                              <pre className="mt-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-slate-700">
                                {JSON.stringify(
                                  trace.toolOutputSummary,
                                  null,
                                  2
                                )}
                              </pre>
                            </div>
                          )}

                          {trace.errorMessage && (
                            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-900">
                              <AlertTriangle
                                className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                                aria-hidden="true"
                              />
                              <span>{trace.errorMessage}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
