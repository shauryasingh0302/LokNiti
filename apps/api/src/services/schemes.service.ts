import { NotFoundError } from "../lib/errors";
import {
  listSchemeMatches as listSchemeMatchesFromRepo,
  replaceSchemeMatches,
  type SchemeMatchRecord,
} from "../repositories/schemes.repository";
import { getProject } from "./projects.service";
import { getChallenge } from "./challenges.service";

// Ported from backend/app/services/schemes.py, including the hardcoded
// scheme list and scoring constants.
const SCHEMES = [
  {
    code: "JJM",
    name: "Jal Jeevan Mission",
    ministry: "Ministry of Jal Shakti",
    keywords: ["water", "water_management", "drinking", "handpump", "sanitation"],
    url: "https://jaljeevanmission.gov.in/",
  },
  {
    code: "PM-KUSUM",
    name: "PM-KUSUM",
    ministry: "Ministry of New and Renewable Energy",
    keywords: ["agriculture", "solar", "irrigation", "pump", "farm"],
    url: "https://pmkusum.mnre.gov.in/",
  },
  {
    code: "AMRUT-2",
    name: "AMRUT 2.0",
    ministry: "Ministry of Housing and Urban Affairs",
    keywords: ["urban_infrastructure", "water", "sewerage", "sanitation", "urban"],
    url: "https://amrut.mohua.gov.in/",
  },
  {
    code: "NIDHI-PRAYAS-2",
    name: "NIDHI PRAYAS 2.0",
    ministry: "Department of Science and Technology",
    keywords: ["prototype", "innovation", "technology", "startup", "design"],
    url: "https://nidhi.dst.gov.in/prayas2-0/",
  },
] as const;

export async function matchProject(projectId: string): Promise<SchemeMatchRecord[]> {
  const project = await getProject(projectId);
  let challenge: Awaited<ReturnType<typeof getChallenge>> | null = null;
  try {
    challenge = await getChallenge(project.challenge_id);
  } catch (err) {
    if (!(err instanceof NotFoundError)) throw err;
  }

  const text = [
    project.title,
    challenge?.title ?? "",
    challenge?.description ?? "",
    challenge?.analysis.domain ?? "",
  ]
    .join(" ")
    .toLowerCase();

  const matches: {
    schemeCode: string;
    schemeName: string;
    ministry: string;
    matchScore: number;
    rationale: string;
    sourceUrl: string;
  }[] = [];

  for (const scheme of SCHEMES) {
    const hits = scheme.keywords.filter((keyword) => text.includes(keyword)).sort();
    if (hits.length === 0 && scheme.code !== "NIDHI-PRAYAS-2") continue;
    const score = hits.length > 0 ? Math.min(95, 48 + hits.length * 14) : 45;
    matches.push({
      schemeCode: scheme.code,
      schemeName: scheme.name,
      ministry: scheme.ministry,
      matchScore: score,
      rationale: `Matched project signals: ${hits.length > 0 ? hits.join(", ") : "prototype-stage innovation"}`,
      sourceUrl: scheme.url,
    });
  }

  return replaceSchemeMatches({ projectId, matches });
}

export async function listMatches(projectId: string): Promise<SchemeMatchRecord[]> {
  return listSchemeMatchesFromRepo(projectId);
}
