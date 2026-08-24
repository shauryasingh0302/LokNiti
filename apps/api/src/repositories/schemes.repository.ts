import db from "@repo/database";
import { NotFoundError } from "../lib/errors";

// Ported from backend/app/services/schemes.py.
export interface SchemeMatchRecord {
  id: string;
  project_id: string;
  scheme_code: string;
  scheme_name: string;
  ministry: string;
  match_score: number;
  rationale: string;
  source_url: string;
  created_at: Date;
}

type SchemeMatchRow = Awaited<ReturnType<typeof db.projectSchemeMatch.findFirstOrThrow>>;

function toSchemeMatchRecord(row: SchemeMatchRow): SchemeMatchRecord {
  return {
    id: row.id,
    project_id: row.projectId,
    scheme_code: row.schemeCode,
    scheme_name: row.schemeName,
    ministry: row.ministry,
    match_score: row.matchScore,
    rationale: row.rationale,
    source_url: row.sourceUrl,
    created_at: row.createdAt,
  };
}

export interface ReplaceSchemeMatchesParams {
  projectId: string;
  matches: {
    schemeCode: string;
    schemeName: string;
    ministry: string;
    matchScore: number;
    rationale: string;
    sourceUrl: string;
  }[];
}

// Replicates match_project's delete+reinsert: prior matches for the project
// are fully replaced on every re-run.
export async function replaceSchemeMatches(
  params: ReplaceSchemeMatchesParams,
): Promise<SchemeMatchRecord[]> {
  return db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id: params.projectId } });
    if (!project) throw new NotFoundError("Project not found");

    await tx.projectSchemeMatch.deleteMany({ where: { projectId: params.projectId } });
    const created: SchemeMatchRow[] = [];
    for (const match of params.matches) {
      created.push(
        await tx.projectSchemeMatch.create({
          data: {
            projectId: params.projectId,
            schemeCode: match.schemeCode,
            schemeName: match.schemeName,
            ministry: match.ministry,
            matchScore: match.matchScore,
            rationale: match.rationale,
            sourceUrl: match.sourceUrl,
          },
        }),
      );
    }
    return created.map(toSchemeMatchRecord);
  });
}

export async function listSchemeMatches(projectId: string): Promise<SchemeMatchRecord[]> {
  const rows = await db.projectSchemeMatch.findMany({
    where: { projectId },
    orderBy: { matchScore: "desc" },
  });
  return rows.map(toSchemeMatchRecord);
}
