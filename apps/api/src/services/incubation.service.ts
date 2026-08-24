import db from "@repo/database";
import { NotFoundError } from "../lib/errors";
import { recordAuditEvent } from "../repositories/audit.repository";
import {
  listIncubationPackages,
  upsertIncubationPackage,
  type IncubationRecord,
} from "../repositories/incubation.repository";
import type { IncubationCreateInput } from "../schemas/governance.schema";

// Ported from backend/app/services/incubation.py.
export async function upsert(
  projectId: string,
  input: IncubationCreateInput,
  actor: { id: string },
): Promise<IncubationRecord> {
  return db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundError("Project not found");

    const record = await upsertIncubationPackage(tx, {
      projectId,
      ventureName: input.venture_name,
      executiveSummary: input.executive_summary,
      readinessLevel: input.readiness_level,
      intellectualPropertyStatus: input.intellectual_property_status,
      fundingRequired: input.funding_required,
      targetIncubator: input.target_incubator ?? null,
      submit: input.submit,
      submittedById: actor.id,
    });

    await recordAuditEvent(tx, {
      entityType: "incubation_package",
      entityId: record.id,
      eventType: input.submit ? "submitted" : "saved",
      actorId: actor.id,
      payload: { project_id: projectId, readiness_level: input.readiness_level },
    });

    return record;
  });
}

export async function listPackages(): Promise<IncubationRecord[]> {
  return listIncubationPackages();
}
