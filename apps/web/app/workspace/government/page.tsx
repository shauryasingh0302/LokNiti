"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Spinner } from "@repo/ui/components/spinner";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { BarChart3 } from "lucide-react";
import { ApiError, governmentDashboard, type GovernmentDashboard } from "../../../lib/api";
import { titleCase } from "../../../lib/format";

const VIEW_ROLES = new Set(["government", "admin"]);

export default function GovernmentDashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  const [dashboard, setDashboard] = useState<GovernmentDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (!role || !VIEW_ROLES.has(role)) {
      router.push("/workspace");
      return;
    }
    governmentDashboard()
      .then(setDashboard)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load dashboard"));
  }, [isPending, role, router]);

  if (isPending || !role || !VIEW_ROLES.has(role)) return null;

  return (
    <main className="flex flex-1 flex-col gap-8 bg-background p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Government Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Operational view across reviews, verifications, and funding.
          </p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {!error && !dashboard && (
          <div className="flex items-center justify-center py-12">
            <Spinner className="size-5 text-muted-foreground" />
          </div>
        )}

        {dashboard && (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Stat label="Challenges Reported" value={dashboard.challenges_reported} />
              <Stat label="Verified Solutions" value={dashboard.verified_solutions} />
              <Stat label="Active Projects" value={dashboard.active_projects} />
              <Stat label="Pending Reviews" value={dashboard.pending_reviews} />
              <Stat label="Pending Verifications" value={dashboard.pending_verifications} />
              <Stat label="Released Tranches" value={dashboard.released_tranches} />
              <Stat
                label="Pledged Amount"
                value={`₹${dashboard.pledged_amount.toLocaleString("en-IN")}`}
              />
              <Stat
                label="Paid Amount"
                value={`₹${dashboard.paid_amount.toLocaleString("en-IN")}`}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Breakdown title="Challenges by Domain" data={dashboard.challenges_by_domain} />
              <Breakdown title="Challenges by District" data={dashboard.challenges_by_district} />
              <Breakdown title="Projects by Stage" data={dashboard.projects_by_stage} />
              <Breakdown title="Funding by Status" data={dashboard.funding_by_status} />
            </div>
          </>
        )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="rounded-sm border-border p-5 shadow-none">
      <div className="text-2xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
    </Card>
  );
}

function Breakdown({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  return (
    <Card className="rounded-sm border-border p-5 shadow-none">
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
              <span className="text-muted-foreground">{titleCase(key)}</span>
              <span className="font-medium">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
