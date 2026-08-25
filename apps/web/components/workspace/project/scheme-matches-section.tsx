"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card } from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import { ApiError, listSchemeMatches, runSchemeMatch, type SchemeMatch } from "../../../lib/api";

const RUN_ROLES = new Set(["faculty", "government", "admin"]);

export function SchemeMatchesSection({
  projectId,
  role,
}: {
  projectId: string;
  role: string | undefined;
}) {
  const [matches, setMatches] = useState<SchemeMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const canRun = role && RUN_ROLES.has(role);

  useEffect(() => {
    let cancelled = false;
    listSchemeMatches(projectId)
      .then((data) => {
        if (!cancelled) setMatches(data);
      })
      .catch(() => {
        // Non-critical — leave the list empty on failure.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  async function handleRun() {
    setRunning(true);
    try {
      const result = await runSchemeMatch(projectId);
      setMatches(result);
      toast.success(`Found ${result.length} matching scheme(s)`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to run scheme matching");
    } finally {
      setRunning(false);
    }
  }

  if (!canRun && matches.length === 0 && !loading) return null;

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Government Scheme Matches</h2>
        {canRun && (
          <Button size="sm" variant="outline" className="rounded-sm" disabled={running} onClick={handleRun}>
            {running ? "Matching…" : "Find matching schemes"}
          </Button>
        )}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        {matches.map((m) => (
          <Card key={m.id} className="rounded-sm border-border p-4 shadow-none text-sm">
            <div className="flex items-center justify-between">
              <a href={m.source_url} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
                {m.scheme_name}
              </a>
              <span className="text-xs text-muted-foreground">{m.match_score}% match</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{m.ministry}</p>
            <p className="mt-2 text-xs">{m.rationale}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
