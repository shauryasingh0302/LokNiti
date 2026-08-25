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
import {
  accessChallengeMedia,
  ApiError,
  createProject,
  getChallenge,
  listChallengeMedia,
  transcribeChallengeMedia,
  type Challenge,
  type MediaAsset,
} from "../../../lib/api";
import { formatDate, statusLabel, titleCase } from "../../../lib/format";

const CLAIMABLE_STATUSES = new Set(["verified", "matched"]);
const CLAIM_ROLES = new Set(["faculty", "admin"]);
const MEDIA_VIEW_ROLES = new Set(["faculty", "panchayat", "government", "admin"]);
const TRANSCRIBE_ROLES = new Set(["faculty", "government", "admin"]);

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
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [mediaLoading, setMediaLoading] = useState(true);
  const [mediaBusy, setMediaBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getChallenge(params.id)
      .then((data) => {
        if (!cancelled) setChallenge(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Failed to load challenge");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  useEffect(() => {
    let cancelled = false;
    setMediaLoading(true);
    listChallengeMedia(params.id)
      .then((data) => {
        if (!cancelled) setMedia(data);
      })
      .catch(() => {
        // Evidence is supplementary — a failure here shouldn't block the page.
      })
      .finally(() => {
        if (!cancelled) setMediaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  const role = (session?.user as { role?: string } | undefined)?.role;
  const canClaim =
    challenge && CLAIMABLE_STATUSES.has(challenge.status) && role && CLAIM_ROLES.has(role);
  const canViewMedia = role && MEDIA_VIEW_ROLES.has(role);
  const canTranscribe = role && TRANSCRIBE_ROLES.has(role);

  async function handleClaim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challenge) return;
    setClaiming(true);
    try {
      const project = await createProject({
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

  async function handleViewMedia(mediaId: string) {
    setMediaBusy(mediaId);
    try {
      const access = await accessChallengeMedia(params.id, mediaId);
      window.open(access.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to open evidence");
    } finally {
      setMediaBusy(null);
    }
  }

  async function handleTranscribe(mediaId: string) {
    setMediaBusy(mediaId);
    try {
      const result = await transcribeChallengeMedia(params.id, mediaId);
      toast.success(result.message ?? `Transcription status: ${result.status}`);
      setMedia((prev) =>
        prev.map((m) =>
          m.id === mediaId
            ? { ...m, transcription_status: result.status, transcript: result.transcript }
            : m,
        ),
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to request transcription");
    } finally {
      setMediaBusy(null);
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

      {(canViewMedia || media.length > 0 || mediaLoading) && (
        <Card className="mt-6 rounded-sm border-slate-200 p-5 shadow-none">
          <h2 className="font-medium">Evidence</h2>
          {mediaLoading && <p className="mt-2 text-sm text-slate-500">Loading evidence…</p>}
          {!mediaLoading && media.length === 0 && (
            <p className="mt-2 text-sm text-slate-500">No evidence uploaded yet.</p>
          )}
          {!mediaLoading && media.length > 0 && (
            <ul className="mt-3 space-y-2">
              {media.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-slate-200 p-3 text-sm"
                >
                  <div>
                    <span className="font-medium">{m.original_filename ?? m.id}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      {titleCase(m.media_type)} · {titleCase(m.authenticity_status)}
                    </span>
                    {m.media_type === "audio" && (
                      <span className="ml-2 text-xs text-slate-500">
                        Transcript: {titleCase(m.transcription_status)}
                      </span>
                    )}
                    {m.transcript && (
                      <p className="mt-1 text-xs text-slate-600">{m.transcript}</p>
                    )}
                  </div>
                  {canViewMedia && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-sm"
                        disabled={mediaBusy === m.id}
                        onClick={() => handleViewMedia(m.id)}
                      >
                        View
                      </Button>
                      {m.media_type === "audio" && canTranscribe && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-sm"
                          disabled={mediaBusy === m.id}
                          onClick={() => handleTranscribe(m.id)}
                        >
                          Transcribe
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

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
