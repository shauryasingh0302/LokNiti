import type { ImpactSummary } from "../../lib/api";

/**
 * The only numbers on this page that are not illustrative: everything here
 * comes from GET /api/dashboard/public-scorecard. When the API is unreachable
 * the caller renders nothing rather than substituting placeholder figures.
 */
export function PlatformStats({ summary }: { summary: ImpactSummary }) {
  // Counters that are still at zero are dropped rather than padded with
  // placeholder figures — an empty metric is left out, never invented.
  const stats = [
    { label: "Issues reported", raw: summary.challenges_reported, value: summary.challenges_reported.toLocaleString("en-IN") },
    { label: "Verified solutions", raw: summary.verified_solutions, value: summary.verified_solutions.toLocaleString("en-IN") },
    { label: "Resolution rate", raw: summary.resolution_rate, value: `${summary.resolution_rate}%` },
    { label: "Funds pledged", raw: summary.funds_pledged, value: `₹${summary.funds_pledged.toLocaleString("en-IN")}` },
  ].filter((stat) => stat.raw > 0);

  if (stats.length === 0) return null;

  return (
    <section aria-label="Platform activity" className="border-t bg-muted/30">
      <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Live platform activity
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="text-sm text-muted-foreground">{stat.label}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
