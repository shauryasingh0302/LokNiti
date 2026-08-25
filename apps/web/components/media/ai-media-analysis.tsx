"use client";

import { Badge } from "@repo/ui/components/badge";
import { AlertTriangle, Loader2, ShieldQuestion, Sparkles } from "lucide-react";
import type { MediaAnalysis } from "../../lib/api";
import { titleCase } from "../../lib/format";

// Shared renderer for a stored AI media analysis, used by both the report
// form and the challenge detail page so the two never drift.
//
// Wording is deliberately hedged. The backend's provider is a vision model,
// not a forensic authenticity tool, so nothing here may read as proof — see
// apps/api/src/services/ai/types.ts.

const SEVERITY_STYLES: Record<string, string> = {
  low: "border-slate-200 bg-slate-50 text-slate-700",
  medium: "border-amber-200 bg-amber-50 text-amber-800",
  high: "border-orange-200 bg-orange-50 text-orange-800",
  critical: "border-red-200 bg-red-50 text-red-800",
};

const AUTHENTICITY_LABELS: Record<string, string> = {
  likely_authentic: "Likely authentic",
  potentially_manipulated: "Potentially manipulated",
  uncertain: "Uncertain",
};

const AUTHENTICITY_STYLES: Record<string, string> = {
  likely_authentic: "border-emerald-200 bg-emerald-50 text-emerald-800",
  potentially_manipulated: "border-red-200 bg-red-50 text-red-800",
  uncertain: "border-slate-200 bg-slate-50 text-slate-700",
};

const FAILURE_MESSAGES: Record<string, string> = {
  not_configured: "Image analysis is not configured on this server.",
  unsupported_media: "This file type is not analysed automatically.",
  timeout: "The analysis service did not respond in time.",
  provider_error: "The analysis service could not be reached.",
  invalid_response: "The analysis service returned an unusable result.",
};

export function authenticityLabel(value: string | null): string {
  if (!value) return "Not assessed";
  return AUTHENTICITY_LABELS[value] ?? titleCase(value);
}

export function AiAnalysisPending({ label = "Analysing evidence…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

export function AiAnalysisUnavailable({
  analysis,
  onRetry,
  retrying,
}: {
  analysis?: MediaAnalysis | null;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  const detail = analysis?.failure_reason
    ? (FAILURE_MESSAGES[analysis.failure_reason] ?? titleCase(analysis.failure_reason))
    : "The evidence was stored, but no assessment was produced.";
  return (
    <div className="rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
      <p className="flex items-center gap-2 font-medium text-slate-700">
        <ShieldQuestion className="h-4 w-4" aria-hidden />
        AI analysis unavailable
      </p>
      <p className="mt-1 text-xs text-slate-600">
        {detail} The report was submitted normally and will be reviewed manually.
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-2 text-xs font-medium text-slate-700 underline underline-offset-2 disabled:opacity-50"
        >
          {retrying ? "Retrying…" : "Retry analysis"}
        </button>
      )}
    </div>
  );
}

// `detailed` adds the provider/model/duplicate-likelihood/raw block that only
// reviewer roles (faculty, panchayat, government, admin) should see.
export function AiMediaAnalysis({
  analysis,
  detailed = false,
  onRetry,
  retrying,
}: {
  analysis: MediaAnalysis | null | undefined;
  detailed?: boolean;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  if (!analysis || analysis.status !== "completed") {
    if (analysis?.status === "skipped") return null;
    return <AiAnalysisUnavailable analysis={analysis} onRetry={onRetry} retrying={retrying} />;
  }

  const confidencePct =
    analysis.confidence === null ? null : Math.round(analysis.confidence * 100);
  const severity = analysis.severity ?? "low";

  return (
    <div className="rounded-sm border border-slate-200 bg-white px-3 py-3 text-sm">
      <p className="flex items-center gap-2 text-sm font-medium text-slate-900">
        <Sparkles className="h-4 w-4 text-slate-500" aria-hidden />
        AI Evidence Assessment
      </p>

      {analysis.is_civic_issue === false && (
        <p className="mt-2 flex items-start gap-2 rounded-sm border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          This image does not appear to show a civic issue. It has been sent for manual review.
        </p>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        <Cell label="Category">
          {analysis.category ? titleCase(analysis.category) : "—"}
          {analysis.subcategory && (
            <span className="block text-xs font-normal text-slate-500">
              {analysis.subcategory}
            </span>
          )}
        </Cell>
        <Cell label="Severity">
          <Badge
            variant="outline"
            className={`rounded-sm ${SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.low}`}
          >
            {titleCase(severity)}
          </Badge>
        </Cell>
        <Cell label="Confidence">{confidencePct === null ? "—" : `${confidencePct}%`}</Cell>
        <Cell label="Media assessment">
          <Badge
            variant="outline"
            className={`rounded-sm ${
              AUTHENTICITY_STYLES[analysis.authenticity ?? ""] ?? AUTHENTICITY_STYLES.uncertain
            }`}
          >
            {authenticityLabel(analysis.authenticity)}
          </Badge>
        </Cell>
      </dl>

      {analysis.summary && <p className="mt-3 text-sm text-slate-700">{analysis.summary}</p>}

      {analysis.observations.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            AI observations
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-slate-700">
            {analysis.observations.map((observation, index) => (
              <li key={index}>{observation}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-xs text-slate-500">
        An automated assessment of what the photo appears to show — not proof of authenticity.
        A reviewer makes the final call.
      </p>

      {detailed && (
        <details className="mt-3 border-t border-slate-100 pt-2">
          <summary className="cursor-pointer text-xs font-medium text-slate-600">
            Reviewer detail
          </summary>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
            <Cell label="Provider">{analysis.provider}</Cell>
            <Cell label="Model">
              <span className="break-all font-mono text-xs">{analysis.model}</span>
            </Cell>
            <Cell label="Duplicate likelihood">
              {analysis.duplicate_likelihood === null
                ? "—"
                : `${Math.round(analysis.duplicate_likelihood * 100)}%`}
            </Cell>
            <Cell label="Model priority score">{analysis.priority_score ?? "—"}</Cell>
            <Cell label="Analysed at">
              {new Date(analysis.analyzed_at).toLocaleString("en-IN")}
            </Cell>
          </dl>
          <p className="mt-2 text-xs text-slate-500">
            Duplicate likelihood comes from LokNiti&apos;s existing exact-match evidence check,
            not from the vision model.
          </p>
          {analysis.raw_result !== undefined && (
            <pre className="mt-2 max-h-56 overflow-auto rounded-sm bg-slate-50 p-2 text-[11px] leading-snug text-slate-700">
              {JSON.stringify(analysis.raw_result, null, 2)}
            </pre>
          )}
        </details>
      )}

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-2 text-xs font-medium text-slate-600 underline underline-offset-2 disabled:opacity-50"
        >
          {retrying ? "Re-analysing…" : "Re-run analysis"}
        </button>
      )}
    </div>
  );
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}
