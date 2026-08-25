"use client";

import { useEffect, useState, useMemo } from "react";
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
import { FileText, Search, Plus } from "lucide-react";
import { ApiError, DOMAINS, listChallenges, type Challenge } from "../../lib/api";
import { formatDate, statusLabel, titleCase } from "../../lib/format";

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [domain, setDomain] = useState<string>("all");
  const [district, setDistrict] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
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
    return () => {
      cancelled = true;
    };
  }, [domain, district]);

  // Apply client-side filters and sorting
  const filteredAndSortedChallenges = useMemo(() => {
    let items = [...challenges];

    // Status filter
    if (status !== "all") {
      items = items.filter((c) => c.status === status);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.reference.toLowerCase().includes(q)
      );
    }

    // Sorting
    items.sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === "oldest") {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === "priority") {
        return b.analysis.priority_score - a.analysis.priority_score;
      }
      return 0;
    });

    return items;
  }, [challenges, status, searchQuery, sortBy]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Public Civic Issues</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse, search, and monitor civic issues reported in communities.
          </p>
        </div>
        <Button asChild className="rounded-sm bg-black text-white hover:bg-slate-800">
          <Link href="/challenges/new">
            <Plus className="mr-1.5 h-4 w-4" /> Report an Issue
          </Link>
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-5">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search issues..."
            className="pl-9 rounded-sm"
          />
        </div>
        <div>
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
        <div>
          <Input
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="Filter by district"
            className="rounded-sm"
          />
        </div>
        <div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="rounded-sm">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="received">Received</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="claimed">Claimed</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="duplicate">Duplicate</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="rounded-sm">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="priority">High Priority First</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Spinner className="size-5 text-slate-400" />
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && filteredAndSortedChallenges.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileText />
              </EmptyMedia>
              <EmptyTitle>No civic issues found</EmptyTitle>
              <EmptyDescription>
                Try adjusting your search query, filters, or report a new issue.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {filteredAndSortedChallenges.map((challenge) => (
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
                  <h2 className="mt-1.5 font-medium text-slate-900">{challenge.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    📍 {challenge.location.locality}, {challenge.location.district}
                  </p>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge variant="secondary">{titleCase(challenge.analysis.domain)}</Badge>
                    {challenge.analysis.priority_score && (
                      <span className="text-slate-400">
                        Priority Score: {challenge.analysis.priority_score}
                      </span>
                    )}
                    <div className="mt-0.5">{formatDate(challenge.created_at)}</div>
                  </div>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
