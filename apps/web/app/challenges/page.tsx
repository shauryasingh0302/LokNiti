"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@repo/ui/components/button";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { api, ApiError, DOMAINS, type Challenge } from "../../lib/api";
import { formatDate, statusLabel, titleCase } from "../../lib/format";

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [domain, setDomain] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const query = domain !== "all" ? `?domain=${domain}` : "";
    api
      .get<Challenge[]>(`/api/challenges${query}`)
      .then(setChallenges)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load challenges"))
      .finally(() => setLoading(false));
  }, [domain]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Challenges</h1>
          <p className="mt-1 text-sm text-slate-600">
            Civic challenges reported across districts, routed to student and
            industry teams.
          </p>
        </div>
        <Button asChild className="rounded-sm bg-black text-white hover:bg-slate-800">
          <Link href="/challenges/new">Report an Issue</Link>
        </Button>
      </div>

      <div className="mt-6 w-48">
        <Select value={domain} onValueChange={setDomain}>
          <SelectTrigger className="rounded-sm">
            <SelectValue placeholder="All domains" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All domains</SelectItem>
            {DOMAINS.map((d) => (
              <SelectItem key={d} value={d}>
                {titleCase(d)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-8 space-y-3">
        {loading && <p className="text-sm text-slate-500">Loading challenges…</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && challenges.length === 0 && (
          <p className="text-sm text-slate-500">No challenges reported yet.</p>
        )}
        {challenges.map((challenge) => (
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
                  <h2 className="mt-1.5 font-medium">{challenge.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {challenge.location.locality}, {challenge.location.district}
                  </p>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div>{titleCase(challenge.analysis.domain)}</div>
                  <div className="mt-1">{formatDate(challenge.created_at)}</div>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
