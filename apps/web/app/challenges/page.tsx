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
import { Input } from "@repo/ui/components/input";
import { Spinner } from "@repo/ui/components/spinner";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { FileText } from "lucide-react";
import { ApiError, DOMAINS, listChallenges, type Challenge } from "../../lib/api";
import { formatDate, statusLabel, titleCase } from "../../lib/format";

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [domain, setDomain] = useState<string>("all");
  const [district, setDistrict] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const timeout = setTimeout(() => {
      listChallenges({ domain: domain !== "all" ? domain : undefined, district: district || undefined })
        .then((data) => {
          if (!cancelled) setChallenges(data);
        })
        .catch((err) => {
          if (!cancelled) setError(err instanceof ApiError ? err.message : "Failed to load challenges");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [domain, district]);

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

      <div className="mt-6 flex flex-wrap gap-3">
        <div className="w-48">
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
        <Input
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder="Filter by district"
          className="w-48 rounded-sm"
        />
      </div>

      <div className="mt-8 space-y-3">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Spinner className="size-5 text-slate-400" />
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && challenges.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileText />
              </EmptyMedia>
              <EmptyTitle>No challenges reported yet</EmptyTitle>
              <EmptyDescription>Be the first to report a civic challenge in your area.</EmptyDescription>
            </EmptyHeader>
          </Empty>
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
