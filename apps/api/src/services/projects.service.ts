import { randomUUID } from "node:crypto";
import db from "@repo/database";
import { ConflictError, NotFoundError } from "../lib/errors";
import { recordAuditEvent } from "../repositories/audit.repository";
import {
  createProjectWithMilestones,
  findMilestone,
  findProjectById,
  listProjects as listProjectsFromRepo,
  projectExistsForChallenge,
  updateProjectStage,
  verifyMilestoneRecord,
  type ProjectRecord,
} from "../repositories/projects.repository";
import type { ProjectCreateInput, ProjectStage } from "../schemas/project.schema";

// Ported from backend/app/services/projects.py.
export async function createProject(
  input: ProjectCreateInput,
  actor: { id: string } | null,
): Promise<ProjectRecord> {
  return db.$transaction(async (tx) => {
    const challenge = await tx.challenge.findUnique({ where: { id: input.challenge_id } });
    if (!challenge) throw new NotFoundError("Challenge not found");
    if (challenge.status !== "verified" && challenge.status !== "matched") {
      throw new ConflictError("Only verified challenges can be claimed");
    }
    if (await tx.project.findUnique({ where: { challengeId: input.challenge_id } })) {
      throw new ConflictError("Challenge has already been claimed");
    }

    const projectId = randomUUID();
    const project = await createProjectWithMilestones(tx, {
      id: projectId,
      input,
      facultyOwnerId: actor?.id ?? null,
      problemStatement: actor ? challenge.description : null,
    });

    await tx.challenge.update({ where: { id: input.challenge_id }, data: { status: "claimed" } });

    if (actor) {
      await recordAuditEvent(tx, {
        entityType: "project",
        entityId: projectId,
        eventType: "challenge_claimed",
        actorId: actor.id,
        payload: { challenge_id: input.challenge_id, institution: input.institution },
      });
    }

    return project;
  });
}

export async function getProject(projectId: string): Promise<ProjectRecord> {
  const project = await findProjectById(projectId);
  if (!project) throw new NotFoundError("Project not found");
  return project;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  return listProjectsFromRepo();
}

export async function updateStage(projectId: string, stage: ProjectStage): Promise<ProjectRecord> {
  await getProject(projectId);
  const updated = await updateProjectStage(projectId, stage);
  if (!updated) throw new NotFoundError("Project not found");
  return updated;
}

export async function verifyMilestone(
  projectId: string,
  milestoneId: string,
  paymentReference: string | null,
): Promise<ProjectRecord> {
  await getProject(projectId);
  const milestone = await findMilestone(projectId, milestoneId);
  if (!milestone) throw new NotFoundError("Milestone not found");
  return verifyMilestoneRecord(projectId, milestoneId, paymentReference);
}
