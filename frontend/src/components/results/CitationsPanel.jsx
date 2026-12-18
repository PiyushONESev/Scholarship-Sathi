import { BookOpen, ExternalLink, FileText, Globe } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import Badge from '../ui/Badge';
import { EmptyState } from '../ui/StateDisplay';
import { formatDateTime } from '../../utils/formatters';

function getSourceTypeLabel(sourceType) {
  switch (sourceType) {
    case 'web':
      return { label: 'Web Source', icon: Globe };
    case 'uploaded_document':
      return { label: 'Uploaded Document', icon: FileText };
    case 'internal_kb':
      return { label: 'Internal KB', icon: BookOpen };
    default:
      return { label: 'Reference', icon: FileText };
  }
}

export default function CitationsPanel({ citations = [], activeCitationId }) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-blue-600" aria-hidden="true" />
          <h2 className="text-base font-bold text-navy-900">Source Citations</h2>
        </div>
        <Badge tone="blue">{citations.length} Sources</Badge>
      </CardHeader>

      <CardContent>
        {citations.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No citations attached"
            description="Verified findings always link back to retrieved web URLs or document excerpts."
          />
        ) : (
          <div className="space-y-3">
            {citations.map((cit) => {
              const typeMeta = getSourceTypeLabel(cit.sourceType);
              const TypeIcon = typeMeta.icon;
              const isHighlighted = activeCitationId === cit.sourceId;

              return (
                <article
                  key={cit.sourceId}
                  id={`citation-${cit.sourceId}`}
                  className={`rounded-xl border p-4 transition-colors ${
                    isHighlighted
                      ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-200'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-navy-900 px-2 text-xs font-bold text-white">
                        {cit.sourceId}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                        <TypeIcon className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                        {typeMeta.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Retrieved {formatDateTime(cit.retrievedAt)}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-navy-900">
                    {cit.title}
                  </h3>

                  {cit.snippet && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      “{cit.snippet}”
                    </p>
                  )}

                  {cit.url && (
                    <a
                      href={cit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 break-all"
                    >
                      {cit.url}
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  )}

                  {!cit.url && cit.documentId && (
                    <p className="mt-2 text-[11px] font-medium text-slate-500">
                      Document ID: {cit.documentId} · Chunk #{cit.chunkIndex ?? 0}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
