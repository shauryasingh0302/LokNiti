"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { ApiError, verifyProjectMilestone, type Milestone, type Project } from "../../../lib/api";

const VERIFY_ROLES = new Set(["faculty", "industry", "admin"]);

export function MilestonesSection({
  projectId,
  milestones,
  role,
  onUpdated,
}: {
  projectId: string;
  milestones: Milestone[];
  role: string | undefined;
  onUpdated: (project: Project) => void;
}) {
  const [references, setReferences] = useState<Record<string, string>>({});
  const [verifying, setVerifying] = useState<string | null>(null);
  const canVerify = role && VERIFY_ROLES.has(role);

  async function handleVerify(milestoneId: string) {
    setVerifying(milestoneId);
    try {
      const updated = await verifyProjectMilestone(
        projectId,
        milestoneId,
        references[milestoneId]?.trim() || undefined,
      );
      onUpdated(updated);
      toast.success("Milestone verified");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to verify milestone");
    } finally {
      setVerifying(null);
    }
  }

  return (
    <section>
      <h2 className="font-medium">Milestones</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
        {milestones.map((m) => (
          <Card key={m.id} className="rounded-sm border-border p-4 shadow-none">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{m.name}</span>
              <Badge variant={m.verified ? "default" : "outline"}>
                {m.verified ? "Verified" : "Pending"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{m.tranche_percent}% tranche</p>
            {!m.verified && canVerify && (
              <div className="mt-3 space-y-2">
                <Input
                  placeholder="Payment reference (optional)"
                  value={references[m.id] ?? ""}
                  onChange={(e) =>
                    setReferences((prev) => ({ ...prev, [m.id]: e.target.value }))
                  }
                  disabled={verifying === m.id}
                  className="h-8 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full rounded-sm"
                  disabled={verifying === m.id}
                  onClick={() => handleVerify(m.id)}
                >
                  {verifying === m.id ? "Verifying…" : "Verify milestone"}
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
}
