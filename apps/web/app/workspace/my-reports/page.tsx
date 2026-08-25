"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import { Button } from "@repo/ui/components/button";
import { FileText, PlusCircle } from "lucide-react";
import { listChallenges, listProjects, type Challenge, type Project } from "../../../lib/api";
import { DeleteChallengeButton } from "../../../components/challenges/delete-challenge-button";
import { formatDate, statusLabel, titleCase } from "../../../lib/format";

export default function MyReportsPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    
    // Ask the API for this account's reports. Ownership is resolved server-side
    // from reporter_id (the session that filed the report); the page must not
    // re-derive it from reporter_name/reporter_phone, which are free text.
    Promise.all([listChallenges({ mine: true }), listProjects()])
      .then(([challengesData, projectsData]) => {
        setChallenges(challengesData);
        setProjects(projectsData);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session]);

  // Already scoped to this account by the API — no client-side filtering.
  const myReports = challenges;

  // Create a map of challengeId to project/institution
  const challengeProjectsMap = useMemo(() => {
    const map = new Map<string, Project>();
    for (const p of projects) {
      map.set(p.challenge_id, p);
    }
    return map;
  }, [projects]);

  if (isPending || !session) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner className="size-8 text-muted-foreground" />
      </div>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Reported Issues</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track escalation progress and resolution status of the issues you reported.
          </p>
        </div>
        <Button asChild className="rounded-sm bg-black text-white hover:bg-slate-800">
          <Link href="/challenges/new">
            <PlusCircle className="mr-2 h-4 w-4" /> Report New Issue
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-6 text-slate-400" />
        </div>
      ) : myReports.length === 0 ? (
        <Card className="rounded-sm border-dashed border-2 border-border p-12 text-center max-w-xl mx-auto mt-6">
          <FileText className="mx-auto h-10 w-10 text-muted-foreground opacity-50" />
          <h3 className="mt-3 font-semibold text-lg">No reports submitted yet</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Issues you report while signed in appear here. Reports filed before
            you signed in were submitted anonymously and cannot be linked to
            your account.
          </p>
          <Button asChild className="mt-6 rounded-sm bg-black text-white" size="sm">
            <Link href="/challenges/new">Report an Issue</Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {myReports.map((c) => {
            const linkedProject = challengeProjectsMap.get(c.id);
            return (
              <Link key={c.id} href={`/challenges/${c.id}`}>
                <Card className="rounded-sm border-slate-200 p-5 shadow-none transition hover:border-slate-400">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-400">{c.reference}</span>
                        <Badge variant="outline" className="capitalize">
                          {statusLabel(c.status)}
                        </Badge>
                        {linkedProject && (
                          <Badge className="bg-blue-50 text-blue-700 border border-blue-200 shadow-none text-xs font-medium">
                            Authority Assigned
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-slate-900 text-base">{c.title}</h3>
                      <p className="text-sm text-slate-600">
                        📍 {c.location.locality}, {c.location.district}
                      </p>
                      {linkedProject && (
                        <p className="text-xs text-muted-foreground">
                          Escalated to: <span className="font-medium text-slate-700">{linkedProject.institution}</span> ({titleCase(linkedProject.stage)})
                        </p>
                      )}
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <Badge variant="secondary" className="mb-1">
                        {titleCase(c.analysis.domain)}
                      </Badge>
                      <div>Reported: {formatDate(c.created_at)}</div>
                      <div className="mt-1 font-mono text-[10px]">Priority: {c.analysis.priority_score}</div>
                      {c.can_delete && (
                        <div className="mt-2 flex justify-end">
                          <DeleteChallengeButton
                            challengeId={c.id}
                            title={c.title}
                            onDeleted={() =>
                              setChallenges((prev) => prev.filter((x) => x.id !== c.id))
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
