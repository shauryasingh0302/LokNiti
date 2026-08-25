"use client";

import { useEffect, useState } from "react";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Textarea } from "@repo/ui/components/textarea";
import { Spinner } from "@repo/ui/components/spinner";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@repo/ui/components/empty";
import { ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { ApiError, decideChallengeReview, reviewQueue, type ReviewQueueItem } from "../../../lib/api";
import { titleCase } from "../../../lib/format";

export default function ReviewQueuePage() {
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [deciding, setDeciding] = useState<string | null>(null);

  function load() {
    setLoading(true);
    reviewQueue()
      .then(setItems)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load review queue"),
      )
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function decide(challengeId: string, decision: "approve" | "reject") {
    const note = notes[challengeId]?.trim();
    if (!note || note.length < 3) {
      toast.error("Add a note (at least 3 characters) before deciding");
      return;
    }
    setDeciding(challengeId);
    try {
      await decideChallengeReview(challengeId, { decision, notes: note });
      toast.success(decision === "approve" ? "Challenge approved" : "Challenge rejected");
      setItems((prev) => prev.filter((item) => item.challenge.id !== challengeId));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to submit decision");
    } finally {
      setDeciding(null);
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Review Queue</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Challenges flagged as duplicates or low-confidence classifications,
            awaiting a manual decision.
          </p>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Spinner className="size-5 text-muted-foreground" />
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && items.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardCheck />
              </EmptyMedia>
              <EmptyTitle>Nothing pending review</EmptyTitle>
              <EmptyDescription>
                Flagged and duplicate challenges will show up here when they need a decision.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        <div className="space-y-4">
          {items.map(({ challenge, reason }) => (
            <Card key={challenge.id} className="rounded-sm border-border p-5 shadow-none">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {challenge.reference}
                    </span>
                    <Badge variant="outline">{titleCase(challenge.analysis.domain)}</Badge>
                  </div>
                  <h2 className="mt-1.5 font-medium">{challenge.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{reason}</p>
                </div>
              </div>

              <Textarea
                placeholder="Review notes (required)"
                value={notes[challenge.id] ?? ""}
                onChange={(e) =>
                  setNotes((prev) => ({ ...prev, [challenge.id]: e.target.value }))
                }
                rows={2}
                className="mt-3"
                disabled={deciding === challenge.id}
              />
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="rounded-sm bg-black text-white hover:bg-slate-800"
                  disabled={deciding === challenge.id}
                  onClick={() => decide(challenge.id, "approve")}
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-sm"
                  disabled={deciding === challenge.id}
                  onClick={() => decide(challenge.id, "reject")}
                >
                  Reject
                </Button>
              </div>
            </Card>
          ))}
        </div>
    </main>
  );
}
