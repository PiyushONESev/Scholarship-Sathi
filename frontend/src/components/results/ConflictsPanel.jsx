import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import Badge from '../ui/Badge';
import { EmptyState } from '../ui/StateDisplay';

export default function ConflictsPanel({ conflicts = [], onSelectCitation }) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle
            className="h-4 w-4 text-amber-600"
            aria-hidden="true"
          />
          <h2 className="text-base font-bold text-navy-900">
            Conflicting Information
          </h2>
        </div>
        <Badge tone={conflicts.length > 0 ? 'warning' : 'success'}>
          {conflicts.length > 0
            ? `${conflicts.length} Conflict${conflicts.length > 1 ? 's' : ''} Flagged`
            : 'No Conflicts Flagged'}
        </Badge>
      </CardHeader>

      <CardContent>
        {conflicts.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No source contradictions detected"
            description="No conflicting deadlines, amounts, or eligibility rules were flagged across the retrieved sources for this session."
          />
        ) : (
          <div className="space-y-4">
            {conflicts.map((conflict) => (
              <div
                key={conflict.conflictId}
                className="rounded-xl border border-amber-200 bg-amber-50/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-navy-900">
                    {conflict.scholarshipName}
                  </h3>
                  <Badge tone="warning" className="uppercase">
                    {conflict.field}
                  </Badge>
                </div>

                <p className="mt-2 text-sm text-slate-700">
                  {conflict.description}
                </p>

                {conflict.positions?.length > 0 && (
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {conflict.positions.map((pos, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-amber-200/80 bg-white p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-500">
                            {pos.sourceLabel}
                          </span>
                          {pos.sourceId && (
                            <button
                              type="button"
                              onClick={() => onSelectCitation?.(pos.sourceId)}
                              className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              [{pos.sourceId}]
                            </button>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-navy-900">
                          {pos.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {conflict.resolutionNote && (
                  <p className="mt-3 text-xs font-medium text-amber-950">
                    Recommended Verification: {conflict.resolutionNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
