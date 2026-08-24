"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@repo/auth";
import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Input } from "@repo/ui/components/input";
import { toast } from "sonner";
import { api, ApiError, type Challenge, type Project } from "../../../lib/api";
import { formatDate, statusLabel, titleCase } from "../../../lib/format";

const CLAIMABLE_STATUSES = new Set(["verified", "matched"]);
const CLAIM_ROLES = new Set(["faculty", "admin"]);

export default function ChallengeDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimForm, setClaimForm] = useState({
    institution: "",
    faculty_lead: "",
    student_team: "",
  });

  useEffect(() => {
    api
      .get<Challenge>(`/api/challenges/${params.id}`)
      .then(setChallenge)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load challenge"))
      .finally(() => setLoading(false));
  }, [params.id]);

  const role = (session?.user as { role?: string } | undefined)?.role;
  const canClaim =
    challenge && CLAIMABLE_STATUSES.has(challenge.status) && role && CLAIM_ROLES.has(role);

  async function handleClaim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challenge) return;
    setClaiming(true);
    try {
      const project = await api.post<Project>("/api/projects", {
        challenge_id: challenge.id,
        title: `${challenge.title} — Project`,
        institution: claimForm.institution,
        faculty_lead: claimForm.faculty_lead,
        student_team: claimForm.student_team
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success("Challenge claimed as a project");
      router.push(`/workspace/projects/${project.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to claim challenge");
    } finally {
      setClaiming(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-3xl px-6 py-12 text-sm text-slate-500">Loading…</div>;
  }
  if (error || !challenge) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12 text-sm text-red-600">
        {error ?? "Challenge not found"}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/challenges" className="text-sm text-slate-500 hover:underline">
        ← Back to challenges
      </Link>

      <div className="mt-4 flex items-center gap-2">
        <span className="text-xs font-medium text-slate-400">{challenge.reference}</span>
        <Badge variant="outline">{statusLabel(challenge.status)}</Badge>
        {challenge.analysis.needs_manual_review && (
          <Badge variant="destructive">Needs Review</Badge>
        )}
      </div>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{challenge.title}</h1>
      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{challenge.description}</p>

      <Card className="mt-6 rounded-sm border-slate-200 p-5 shadow-none">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <Detail label="Domain" value={titleCase(challenge.analysis.domain)} />
          <Detail label="Priority Score" value={String(challenge.analysis.priority_score)} />
          <Detail
            label="Location"
            value={`${challenge.location.locality}, ${challenge.location.district}`}
          />
          <Detail label="Reported" value={formatDate(challenge.created_at)} />
        </dl>
      </Card>

      {canClaim && (
        <Card className="mt-6 rounded-sm border-slate-200 p-6 shadow-none">
          <h2 className="font-medium">Claim as a project</h2>
          <p className="mt-1 text-sm text-slate-600">
            Turn this verified challenge into an academic project with
            milestones and funding tracking.
          </p>
          <form onSubmit={handleClaim} className="mt-4 space-y-4">
            <Input
              placeholder="Institution"
              value={claimForm.institution}
              onChange={(e) => setClaimForm((p) => ({ ...p, institution: e.target.value }))}
              minLength={2}
              required
              disabled={claiming}
            />
            <Input
              placeholder="Faculty lead"
              value={claimForm.faculty_lead}
              onChange={(e) => setClaimForm((p) => ({ ...p, faculty_lead: e.target.value }))}
              minLength={2}
              required
              disabled={claiming}
            />
            <Input
              placeholder="Student team (comma-separated names)"
              value={claimForm.student_team}
              onChange={(e) => setClaimForm((p) => ({ ...p, student_team: e.target.value }))}
              required
              disabled={claiming}
            />
            <Button
              type="submit"
              disabled={claiming}
              className="rounded-sm bg-black text-white hover:bg-slate-800"
            >
              {claiming ? "Claiming…" : "Claim Challenge"}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}
