"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  ApiError,
  changeProjectStage,
  PROJECT_STAGES,
  type Project,
  type ProjectStage,
} from "../../../lib/api";
import { titleCase } from "../../../lib/format";

const STAGE_ROLES = new Set(["faculty", "student", "admin"]);

export function StageControl({
  project,
  role,
  onUpdated,
}: {
  project: Project;
  role: string | undefined;
  onUpdated: (project: Project) => void;
}) {
  const [updating, setUpdating] = useState(false);
  const canChange = role && STAGE_ROLES.has(role);

  async function handleChange(stage: string) {
    setUpdating(true);
    try {
      const updated = await changeProjectStage(project.id, stage as ProjectStage);
      onUpdated(updated);
      toast.success(`Stage updated to ${titleCase(stage)}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update stage");
    } finally {
      setUpdating(false);
    }
  }

  if (!canChange) return null;

  return (
    <div className="w-48">
      <Select value={project.stage} onValueChange={handleChange} disabled={updating}>
        <SelectTrigger className="rounded-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PROJECT_STAGES.map((stage) => (
            <SelectItem key={stage} value={stage}>
              {titleCase(stage)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
