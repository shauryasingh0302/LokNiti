import { Card } from "@repo/ui/components/card";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { BarChart3 } from "lucide-react";
import { publicScorecard, type ImpactSummary } from "../../lib/api";
import { titleCase } from "../../lib/format";

async function getSummary(): Promise<ImpactSummary | null> {
  try {
    return await publicScorecard();
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const summary = await getSummary();

  if (!summary) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12 text-sm text-red-600">
        Unable to load the public scorecard right now.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Public Impact Scorecard</h1>
      <p className="mt-1 text-sm text-slate-600">
        Live, aggregated numbers across every challenge and project on LokNiti.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Challenges Reported" value={summary.challenges_reported} />
        <StatCard label="Verified Solutions" value={summary.verified_solutions} />
        <StatCard label="Active Student Teams" value={summary.active_student_teams} />
        <StatCard label="Resolution Rate" value={`${summary.resolution_rate}%`} />
      </div>

      <div className="mt-4">
        <StatCard
          label="Funds Pledged"
          value={`₹${summary.funds_pledged.toLocaleString("en-IN")}`}
        />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <BreakdownCard title="Challenges by Domain" data={summary.challenges_by_domain} />
        <BreakdownCard title="Projects by Stage" data={summary.projects_by_stage} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="rounded-sm border-slate-200 p-5 shadow-none">
      <div className="text-2xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-slate-500">{label}</div>
    </Card>
  );
}

function BreakdownCard({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  return (
    <Card className="rounded-sm border-slate-200 p-5 shadow-none">
      <h2 className="font-medium">{title}</h2>
      {entries.length === 0 ? (
        <Empty className="p-2 md:p-4">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BarChart3 />
            </EmptyMedia>
            <EmptyDescription>No data yet.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="mt-3 space-y-2">
          {entries.map(([key, count]) => (
            <li key={key} className="flex items-center justify-between text-sm">
              <span className="text-slate-700">{titleCase(key)}</span>
              <span className="font-medium">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
