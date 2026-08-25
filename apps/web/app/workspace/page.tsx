"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Spinner } from "@repo/ui/components/spinner";
import { publicScorecard, type ImpactSummary } from "../../lib/api";

interface QuickLink {
  title: string;
  description: string;
  href: string;
  roles?: string[];
}

const QUICK_LINKS: QuickLink[] = [
  { title: "Challenges", description: "Browse and report civic challenges", href: "/challenges" },
  { title: "Projects", description: "View claimed academic and industry projects", href: "/workspace/projects" },
  {
    title: "Review Queue",
    description: "Decide on flagged and duplicate challenges",
    href: "/workspace/review-queue",
    roles: ["government", "admin"],
  },
  { title: "Marketplace", description: "Industry partners and offers", href: "/workspace/marketplace" },
  { title: "Incubation", description: "Prepare and track startup incubation packages", href: "/workspace/incubation" },
  {
    title: "Government Dashboard",
    description: "Operational metrics across the platform",
    href: "/workspace/government",
    roles: ["government", "admin"],
  },
  {
    title: "Audit Trail",
    description: "Every recorded state change",
    href: "/workspace/audit",
    roles: ["government", "admin"],
  },
];

export default function WorkspacePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [summary, setSummary] = useState<ImpactSummary | null>(null);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    publicScorecard()
      .then(setSummary)
      .catch(() => {
        // Home page still works without the scorecard.
      });
  }, []);

  if (isPending) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <Spinner className="mx-auto mb-4 size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const { user } = session;
  const role = (user as { role?: string }).role;
  const links = QUICK_LINKS.filter((link) => !link.roles || (role && link.roles.includes(role)));

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Welcome, {user.name || "User"}!
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            LokNiti routes civic challenges to student and industry teams, and tracks impact
            from report to verified resolution.
          </p>
        </div>

        {summary && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Challenges Reported" value={summary.challenges_reported} />
            <Stat label="Verified Solutions" value={summary.verified_solutions} />
            <Stat label="Active Student Teams" value={summary.active_student_teams} />
            <Stat label="Resolution Rate" value={`${summary.resolution_rate}%`} />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="h-full rounded-sm border-border p-5 shadow-none transition hover:border-foreground/30">
                <h2 className="font-medium">{link.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{link.description}</p>
              </Card>
            </Link>
          ))}
        </div>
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
