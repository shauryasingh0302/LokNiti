import db, { Prisma } from "@repo/database";
import type { ProjectCreateInput } from "../schemas/project.schema";

function toDateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

export interface MilestoneRecord {
  id: string;
  name: string;
  tranche_percent: number;
  amount_pledged: number;
  due_date: string | null;
  verified: boolean;
  payment_reference: string | null;
}

// Mirrors backend/app/repositories/postgres.py's project_from_record. Note
// ProjectRead in the source schema does NOT expose faculty_owner_id or
// problem_statement — those are stored (see create_project) but internal
// only, so they're intentionally absent from this response shape too.
export interface ProjectRecord {
  id: string;
  challenge_id: string;
  title: string;
  institution: string;
  faculty_lead: string;
  student_team: string[];
  academic_credits: number;
  requested_budget: number;
  stage: string;
  milestones: MilestoneRecord[];
  mentorship_hours: number;
  deployment_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

type ProjectRow = Awaited<ReturnType<typeof db.project.findFirstOrThrow>>;
type MilestoneRow = Awaited<ReturnType<typeof db.milestone.findFirstOrThrow>>;

function toMilestoneRecord(row: MilestoneRow): MilestoneRecord {
  return {
    id: row.id,
    name: row.name,
    tranche_percent: row.tranchePercent,
    amount_pledged: row.amountPledged,
    due_date: toDateOnly(row.dueDate),
    verified: row.verified,
    payment_reference: row.paymentReference,
  };
}

function toProjectRecord(row: ProjectRow, milestones: MilestoneRow[]): ProjectRecord {
  return {
    id: row.id,
    challenge_id: row.challengeId,
    title: row.title,
    institution: row.institution,
    faculty_lead: row.facultyLead,
    student_team: (row.studentTeam as string[] | null) ?? [],
    academic_credits: row.academicCredits,
    requested_budget: row.requestedBudget,
    stage: row.stage,
    milestones: milestones.map(toMilestoneRecord),
    mentorship_hours: row.mentorshipHours,
    deployment_verified: row.deploymentVerified,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

async function loadProjectRecord(
  client: Prisma.TransactionClient | typeof db,
  id: string,
): Promise<ProjectRecord | null> {
  const row = await client.project.findUnique({ where: { id } });
  if (!row) return null;
  const milestones = await client.milestone.findMany({ where: { projectId: id } });
  return toProjectRecord(row, milestones);
}

export async function findProjectById(id: string): Promise<ProjectRecord | null> {
  return loadProjectRecord(db, id);
}

export async function projectExistsForChallenge(challengeId: string): Promise<boolean> {
  const row = await db.project.findUnique({ where: { challengeId }, select: { id: true } });
  return row !== null;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const rows = await db.project.findMany({ orderBy: { createdAt: "desc" } });
  const results: ProjectRecord[] = [];
  for (const row of rows) {
    const milestones = await db.milestone.findMany({ where: { projectId: row.id } });
    results.push(toProjectRecord(row, milestones));
  }
  return results;
}

export interface CreateProjectParams {
  id: string;
  input: ProjectCreateInput;
  facultyOwnerId: string | null;
  problemStatement: string | null;
}

// The three-milestone (30/40/30) default structure is ported verbatim from
// backend/app/services/projects.py's create_project.
export async function createProjectWithMilestones(
  tx: Prisma.TransactionClient,
  params: CreateProjectParams,
): Promise<ProjectRecord> {
  const { input } = params;
  const row = await tx.project.create({
    data: {
      id: params.id,
      challengeId: input.challenge_id,
      title: input.title,
      institution: input.institution,
      facultyLead: input.faculty_lead,
      studentTeam: input.student_team,
      academicCredits: input.academic_credits,
      requestedBudget: input.requested_budget,
      stage: "proposal",
      facultyOwnerId: params.facultyOwnerId,
      problemStatement: params.problemStatement,
      milestones: {
        create: [
          { name: "Design approved", tranchePercent: 30 },
          { name: "Prototype completed", tranchePercent: 40 },
          { name: "Field pilot verified", tranchePercent: 30 },
        ],
      },
    },
  });
  const milestones = await tx.milestone.findMany({ where: { projectId: row.id } });
  return toProjectRecord(row, milestones);
}

export async function updateProjectStage(id: string, stage: string): Promise<ProjectRecord | null> {
  const row = await db.project.update({ where: { id }, data: { stage } });
  const milestones = await db.milestone.findMany({ where: { projectId: id } });
  return toProjectRecord(row, milestones);
}

export async function findMilestone(
  projectId: string,
  milestoneId: string,
): Promise<MilestoneRow | null> {
  const row = await db.milestone.findUnique({ where: { id: milestoneId } });
  return row && row.projectId === projectId ? row : null;
}

export async function verifyMilestoneRecord(
  projectId: string,
  milestoneId: string,
  paymentReference: string | null,
): Promise<ProjectRecord> {
  await db.milestone.update({
    where: { id: milestoneId },
    data: { verified: true, paymentReference },
  });
  // touch updatedAt to mirror the source setting project.updated_at on save
  const row = await db.project.update({ where: { id: projectId }, data: {} });
  const milestones = await db.milestone.findMany({ where: { projectId } });
  return toProjectRecord(row, milestones);
}
