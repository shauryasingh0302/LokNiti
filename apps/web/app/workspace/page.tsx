"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import { Button } from "@repo/ui/components/button";
import { FileText, PlusCircle, ArrowRight } from "lucide-react";
import { publicScorecard, listChallenges, type ImpactSummary, type Challenge } from "../../lib/api";
import { formatDate, statusLabel, titleCase } from "../../lib/format";

export default function WorkspacePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [summary, setSummary] = useState<ImpactSummary | null>(null);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loadingChallenges, setLoadingChallenges] = useState(true);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    if (!session) return;
    publicScorecard()
      .then(setSummary)
      .catch(() => {});

    listChallenges()
      .then((data) => {
        // Show up to 5 recent challenges
        setChallenges(data.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => setLoadingChallenges(false));
  }, [session]);

  if (isPending) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <Spinner className="mx-auto mb-4 size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const { user } = session;

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">LokNiti Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Report civic challenges, track media verification, and hold authorities accountable.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild className="rounded-sm bg-black text-white hover:bg-slate-800">
            <Link href="/challenges/new">
              <PlusCircle className="mr-2 h-4 w-4" /> Report an Issue
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-sm">
            <Link href="/challenges">
              Explore Issues <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="Issues Reported" value={summary.challenges_reported} />
          <Stat label="Issues Resolved" value={summary.verified_solutions} />
          <Stat label="Escalated Issues" value={summary.active_student_teams} />
          <Stat label="Resolution Rate" value={`${summary.resolution_rate}%`} />
        </div>
      )}

      <div className="mt-4">
        <h2 className="text-xl font-semibold tracking-tight">Recent Civic Issues</h2>
        <p className="text-sm text-muted-foreground">
          Browse the latest civic problems reported by citizens in your community.
        </p>

        <div className="mt-4 space-y-3">
          {loadingChallenges && (
            <div className="flex items-center justify-center py-12">
              <Spinner className="size-5 text-slate-400" />
            </div>
          )}
          {!loadingChallenges && challenges.length === 0 && (
            <Card className="rounded-sm border-dashed border-2 border-border p-8 text-center">
              <FileText className="mx-auto h-8 w-8 text-muted-foreground opacity-50" />
              <h3 className="mt-2 font-medium">No civic issues reported yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Be the first to report a problem in your neighborhood.
              </p>
              <Button asChild className="mt-4 rounded-sm bg-black text-white" size="sm">
                <Link href="/challenges/new">Report an Issue</Link>
              </Button>
            </Card>
          )}

          {!loadingChallenges &&
            challenges.map((challenge) => (
              <Link key={challenge.id} href={`/challenges/${challenge.id}`}>
                <Card className="rounded-sm border-slate-200 p-5 shadow-none transition hover:border-slate-400">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-400">
                          {challenge.reference}
                        </span>
                        <Badge variant="outline">{statusLabel(challenge.status)}</Badge>
                        {challenge.analysis.needs_manual_review && (
                          <Badge variant="destructive">Needs Review</Badge>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-medium text-slate-900">{challenge.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        📍 {challenge.location.locality}, {challenge.location.district}
                      </p>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <Badge variant="secondary" className="mb-1">
                        {titleCase(challenge.analysis.domain)}
                      </Badge>
                      <div className="mt-1">Reported: {formatDate(challenge.created_at)}</div>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
        </div>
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
