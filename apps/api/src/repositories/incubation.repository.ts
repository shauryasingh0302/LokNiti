import db, { Prisma } from "@repo/database";

// Ported from backend/app/services/incubation.py.
export interface IncubationRecord {
  id: string;
  project_id: string;
  venture_name: string;
  executive_summary: string;
  readiness_level: number;
  intellectual_property_status: string;
  funding_required: number;
  target_incubator: string | null;
  submit: boolean;
  status: string;
  submitted_by: string | null;
  created_at: Date;
  updated_at: Date;
}

type IncubationRow = Awaited<ReturnType<typeof db.incubationPackage.findFirstOrThrow>>;

function toIncubationRecord(row: IncubationRow): IncubationRecord {
  return {
    id: row.id,
    project_id: row.projectId,
    venture_name: row.ventureName,
    executive_summary: row.executiveSummary,
    readiness_level: row.readinessLevel,
    intellectual_property_status: row.intellectualPropertyStatus,
    funding_required: row.fundingRequired,
    target_incubator: row.targetIncubator,
    submit: row.status === "submitted",
    status: row.status,
    submitted_by: row.submittedById,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export interface UpsertIncubationParams {
  projectId: string;
  ventureName: string;
  executiveSummary: string;
  readinessLevel: number;
  intellectualPropertyStatus: string;
  fundingRequired: number;
  targetIncubator: string | null;
  submit: boolean;
  submittedById: string;
}

export async function upsertIncubationPackage(
  tx: Prisma.TransactionClient,
  params: UpsertIncubationParams,
): Promise<IncubationRecord> {
  const status = params.submit ? "submitted" : "draft";
  const row = await tx.incubationPackage.upsert({
    where: { projectId: params.projectId },
    create: {
      projectId: params.projectId,
      ventureName: params.ventureName,
      executiveSummary: params.executiveSummary,
      readinessLevel: params.readinessLevel,
      intellectualPropertyStatus: params.intellectualPropertyStatus,
      fundingRequired: params.fundingRequired,
      targetIncubator: params.targetIncubator,
      status,
      submittedById: params.submittedById,
    },
    update: {
      ventureName: params.ventureName,
      executiveSummary: params.executiveSummary,
      readinessLevel: params.readinessLevel,
      intellectualPropertyStatus: params.intellectualPropertyStatus,
      fundingRequired: params.fundingRequired,
      targetIncubator: params.targetIncubator,
      status,
      submittedById: params.submittedById,
    },
  });
  return toIncubationRecord(row);
}

export async function listIncubationPackages(): Promise<IncubationRecord[]> {
  const rows = await db.incubationPackage.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map(toIncubationRecord);
}
