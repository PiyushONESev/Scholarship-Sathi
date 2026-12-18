import {
  CheckCircle2,
  FileText,
  Globe,
  Play,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

export default function ResearchPlanEditor({
  plan,
  sessionStatus,
  planApproved,
  isSampleData,
  saving,
  executing,
  onPlanChange,
  onSavePlan,
  onApprovePlan,
  onExecute,
}) {
  const isRunning = sessionStatus === 'RUNNING';
  const isLocked = isRunning;

  const handleObjectiveChange = (value) => {
    onPlanChange({
      ...plan,
      objective: value,
    });
  };

  const handleSubQuestionChange = (index, patch) => {
    const updated = plan.subQuestions.map((sq, idx) =>
      idx === index ? { ...sq, ...patch } : sq
    );
    onPlanChange({
      ...plan,
      subQuestions: updated,
    });
  };

  const handleToggleTarget = (index, target) => {
    const current = plan.subQuestions[index]?.sourceTargets || [];
    const exists = current.includes(target);
    const nextTargets = exists
      ? current.filter((t) => t !== target)
      : [...current, target];
    handleSubQuestionChange(index, {
      sourceTargets: nextTargets.length > 0 ? nextTargets : ['web'],
    });
  };

  const handleAddSubQuestion = () => {
    const nextIndex = (plan?.subQuestions?.length || 0) + 1;
    onPlanChange({
      ...plan,
      subQuestions: [
        ...(plan?.subQuestions || []),
        {
          id: `sq-custom-${Date.now()}`,
          question: `Sub-question ${nextIndex}: Specify criteria or deadline to verify...`,
          sourceTargets: ['web'],
          searchQueries: [''],
          enabled: true,
        },
      ],
    });
  };

  const handleRemoveSubQuestion = (index) => {
    if ((plan?.subQuestions?.length || 0) <= 1) return;
    onPlanChange({
      ...plan,
      subQuestions: plan.subQuestions.filter((_, idx) => idx !== index),
    });
  };

  if (!plan) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-navy-900">
              Editable Research Plan
            </h2>
            {planApproved ? (
              <Badge tone="success" dot>
                Plan Approved
              </Badge>
            ) : (
              <Badge tone="warning" dot>
                Review Required
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Refine the research objective, toggle sub-questions, or adjust
            target sources before approving execution.
          </p>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Objective */}
        <div>
          <label
            htmlFor="research-objective"
            className="block text-xs font-semibold uppercase tracking-wide text-navy-800"
          >
            Research Objective
          </label>
          <textarea
            id="research-objective"
            rows={2}
            disabled={isLocked}
            value={plan.objective || ''}
            onChange={(e) => handleObjectiveChange(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
          />
        </div>

        {/* Sub-questions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-navy-800">
              Sub-Questions ({plan.subQuestions?.length || 0})
            </span>
            <Button
              variant="soft"
              size="sm"
              disabled={isLocked}
              onClick={handleAddSubQuestion}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Sub-Question
            </Button>
          </div>

          {(plan.subQuestions || []).map((sq, idx) => (
            <div
              key={sq.id || idx}
              className={`rounded-xl border p-4 transition-colors ${
                sq.enabled
                  ? 'border-slate-200 bg-slate-50/70'
                  : 'border-slate-200/70 bg-slate-100/60 opacity-70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy-900 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={Boolean(sq.enabled)}
                    onChange={(e) =>
                      handleSubQuestionChange(idx, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Sub-Question {idx + 1}
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleToggleTarget(idx, 'web')}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                      sq.sourceTargets?.includes('web')
                        ? 'border-blue-200 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    Web
                  </button>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleToggleTarget(idx, 'documents')}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                      sq.sourceTargets?.includes('documents')
                        ? 'border-blue-200 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    Documents
                  </button>

                  {(plan.subQuestions?.length || 0) > 1 && (
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => handleRemoveSubQuestion(idx)}
                      aria-label={`Remove sub-question ${idx + 1}`}
                      className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={2}
                disabled={isLocked}
                value={sq.question}
                onChange={(e) =>
                  handleSubQuestionChange(idx, { question: e.target.value })
                }
                aria-label={`Sub-question ${idx + 1} text`}
                className="mt-2.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none disabled:bg-slate-50"
              />

              <div className="mt-2.5">
                <label className="block text-[11px] font-medium text-slate-500">
                  Search Queries (comma-separated)
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={(sq.searchQueries || []).join(', ')}
                  onChange={(e) =>
                    handleSubQuestionChange(idx, {
                      searchQueries: e.target.value
                        .split(',')
                        .map((q) => q.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500">
          {isSampleData
            ? 'Sample mode: Plan edits are stored in browser session preview.'
            : 'Editing resets approval until you approve the updated plan.'}
        </span>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            loading={saving}
            disabled={isLocked}
            onClick={onSavePlan}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Plan
          </Button>
          {!planApproved && (
            <Button
              variant="soft"
              size="sm"
              loading={saving}
              disabled={isLocked}
              onClick={onApprovePlan}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Approve Plan
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            loading={executing}
            disabled={isLocked || !planApproved}
            onClick={onExecute}
            title={
              !planApproved
                ? 'Approve the plan first before executing'
                : 'Execute multi-agent research'
            }
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {isSampleData ? 'Simulate Sample Run' : 'Execute Research'}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
