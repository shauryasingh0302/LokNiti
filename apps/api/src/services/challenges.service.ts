import { randomUUID } from "node:crypto";
import db from "@repo/database";
import logger from "../config/logger";
import { ForbiddenError, HttpError, NotFoundError } from "../lib/errors";
import { haversineKm } from "../lib/geo";
import { deleteFile } from "../lib/storage";
import { recordAuditEvent } from "../repositories/audit.repository";
import {
  createChallengeRecord,
  deleteChallengeRecord,
  findChallengeById,
  findChallengeForDeletion,
  listAllChallenges,
  listChallenges as listChallengesFromRepo,
  type ChallengeRecord,
} from "../repositories/challenges.repository";
import type { ChallengeCreateInput, Domain } from "../schemas/challenge.schema";

// Ported from backend/app/services/challenges.py, keeping the same bilingual
// (EN/Hindi) keyword lists and scoring constants so classification behavior
// matches the source exactly.
const DOMAIN_KEYWORDS: Record<Domain, readonly string[]> = {
  water_management: ["water", "handpump", "जल", "पानी", "well", "पेयजल", "borewell", "नल"],
  agriculture: ["farm", "crop", "irrigation", "किसान", "खेती", "फसल", "सिंचाई", "mandi"],
  sanitation: ["drain", "waste", "toilet", "कचरा", "नाली", "sewage", "शौचालय", "garbage"],
  education: ["school", "teacher", "classroom", "विद्यालय", "शिक्षक", "छात्र", "college"],
  healthcare: ["health", "clinic", "medicine", "अस्पताल", "स्वास्थ्य", "doctor", "ambulance"],
  accessibility: ["wheelchair", "ramp", "disabled", "दिव्यांग", "accessible", "सुलभ"],
  environment: ["pollution", "forest", "environment", "प्रदूषण", "जंगल", "river", "धुआं"],
  rural_livelihoods: ["livelihood", "self help group", "रोजगार", "आजीविका", "shg", "कारीगर"],
  urban_infrastructure: ["road", "streetlight", "traffic", "सड़क", "पुल", "बिजली", "footpath"],
  public_service_delivery: ["ration", "pension", "certificate", "राशन", "पेंशन", "आधार", "सरकारी"],
};

const URGENCY_TERMS = [
  "urgent",
  "danger",
  "broken",
  "emergency",
  "accident",
  "unsafe",
  "तुरंत",
  "खतरा",
  "आपात",
  "टूटा",
];
const VULNERABILITY_TERMS = [
  "children",
  "elderly",
  "disabled",
  "pregnant",
  "school",
  "बच्चे",
  "बुजुर्ग",
  "दिव्यांग",
  "गर्भवती",
];

function normalise(text: string): string {
  const matches = text.toLowerCase().match(/[\wऀ-ॿ]+/gu);
  return matches ? matches.join(" ") : "";
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let pos = 0;
  for (;;) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    count += 1;
    pos = idx + needle.length;
  }
  return count;
}

function distanceKm(input: ChallengeCreateInput, existing: ChallengeRecord): number | null {
  const { latitude: lat1, longitude: lon1 } = input.location;
  const { latitude: lat2, longitude: lon2 } = existing.location;
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  return haversineKm(lat1, lon1, lat2, lon2);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let intersection = 0;
  for (const word of a) if (b.has(word)) intersection += 1;
  const union = new Set([...a, ...b]).size;
  return intersection / Math.max(1, union);
}

// Faithful port of Python's difflib.SequenceMatcher.ratio() (Ratcliff/Obershelp
// gestalt pattern matching): find the longest matching block, then recurse on
// the unmatched left/right remainders, summing matched lengths. Does not
// replicate difflib's "autojunk" heuristic (which only affects strings >=200
// chars with a very repetitive character) — an accepted simplification for a
// duplicate-detection heuristic, not a correctness-critical exact match.
function longestMatch(
  a: string,
  b: string,
  alo: number,
  ahi: number,
  blo: number,
  bhi: number,
): [number, number, number] {
  const b2j = new Map<string, number[]>();
  for (let j = blo; j < bhi; j++) {
    const ch = b[j]!;
    let positions = b2j.get(ch);
    if (!positions) {
      positions = [];
      b2j.set(ch, positions);
    }
    positions.push(j);
  }

  let bestI = alo;
  let bestJ = blo;
  let bestSize = 0;
  let j2len = new Map<number, number>();
  for (let i = alo; i < ahi; i++) {
    const newJ2len = new Map<number, number>();
    const positions = b2j.get(a[i]!);
    if (positions) {
      for (const j of positions) {
        const k = (j2len.get(j - 1) ?? 0) + 1;
        newJ2len.set(j, k);
        if (k > bestSize) {
          bestI = i - k + 1;
          bestJ = j - k + 1;
          bestSize = k;
        }
      }
    }
    j2len = newJ2len;
  }
  return [bestI, bestJ, bestSize];
}

function matchingBlockTotal(
  a: string,
  b: string,
  alo: number,
  ahi: number,
  blo: number,
  bhi: number,
): number {
  const [i, j, size] = longestMatch(a, b, alo, ahi, blo, bhi);
  if (size === 0) return 0;
  let total = size;
  if (alo < i && blo < j) total += matchingBlockTotal(a, b, alo, i, blo, j);
  if (i + size < ahi && j + size < bhi) {
    total += matchingBlockTotal(a, b, i + size, ahi, j + size, bhi);
  }
  return total;
}

function sequenceRatio(a: string, b: string): number {
  if (a.length === 0 && b.length === 0) return 1;
  const matched = matchingBlockTotal(a, b, 0, a.length, 0, b.length);
  return (2 * matched) / (a.length + b.length);
}

async function findDuplicate(
  input: ChallengeCreateInput,
): Promise<{ duplicateOfId: string | null; score: number }> {
  const candidateText = normalise(`${input.title} ${input.description}`);
  const candidateWords = new Set(candidateText.split(" ").filter(Boolean));
  const existingChallenges = await listAllChallenges();

  let bestId: string | null = null;
  let bestScore = 0;
  for (const existing of existingChallenges) {
    const existingText = normalise(`${existing.title} ${existing.description}`);
    const existingWords = new Set(existingText.split(" ").filter(Boolean));
    const jaccardScore = jaccard(candidateWords, existingWords);
    const textScore = Math.max(sequenceRatio(candidateText, existingText), jaccardScore);

    const distance = distanceKm(input, existing);
    const sameLocality =
      input.location.district.toLowerCase() === existing.location.district.toLowerCase() &&
      input.location.locality.toLowerCase() === existing.location.locality.toLowerCase();
    const geoScore =
      distance !== null && distance <= 0.25
        ? 1.0
        : distance !== null && distance <= 1
          ? 0.7
          : sameLocality
            ? 0.6
            : 0.0;

    const combined = textScore * 0.72 + geoScore * 0.28;
    if (combined > bestScore) {
      bestId = existing.id;
      bestScore = combined;
    }
  }
  return bestScore >= 0.74 ? { duplicateOfId: bestId, score: bestScore } : { duplicateOfId: null, score: bestScore };
}

interface Analysis {
  domain: Domain;
  priorityScore: number;
  confidence: number;
  duplicateOfId: string | null;
  needsManualReview: boolean;
}

async function analyse(input: ChallengeCreateInput): Promise<Analysis> {
  const text = normalise(`${input.title} ${input.description}`);

  let bestDomain: Domain = DOMAINS_IN_DECLARATION_ORDER[0]!;
  let bestScore = -1;
  for (const domain of DOMAINS_IN_DECLARATION_ORDER) {
    let score = 0;
    for (const keyword of DOMAIN_KEYWORDS[domain]) {
      score += keyword.includes(" ") ? (text.includes(keyword) ? 2 : 0) : countOccurrences(text, keyword);
    }
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain;
    }
  }
  const evidence = bestScore > 0 ? bestScore : 0;
  const confidence = evidence > 0 ? Math.min(0.95, 0.48 + evidence * 0.1) : 0.38;

  const { duplicateOfId, score: duplicateScore } = await findDuplicate(input);

  const urgency = Math.min(25, URGENCY_TERMS.filter((word) => text.includes(word)).length * 12);
  const vulnerability = Math.min(
    15,
    VULNERABILITY_TERMS.filter((word) => text.includes(word)).length * 7,
  );
  const locationQuality = input.location.latitude != null ? 8 : 2;
  const detail = Math.min(15, Math.floor(text.split(" ").filter(Boolean).length / 6));
  const mediaBonus = Math.min(input.media_urls.length * 4, 12);
  const priorityScore = Math.min(
    100,
    32 + urgency + vulnerability + locationQuality + detail + mediaBonus,
  );
  const needsManualReview = confidence < 0.5 || duplicateOfId !== null || duplicateScore >= 0.68;

  return {
    domain: bestDomain,
    priorityScore,
    confidence: Math.round(confidence * 100) / 100,
    duplicateOfId,
    needsManualReview,
  };
}

// Object key order matters for tie-breaking parity with Python's
// max(dict, key=dict.get) (first-inserted key wins ties) — pin it explicitly
// rather than relying on Object.keys() iteration order.
const DOMAINS_IN_DECLARATION_ORDER: readonly Domain[] = [
  "water_management",
  "agriculture",
  "sanitation",
  "education",
  "healthcare",
  "accessibility",
  "environment",
  "rural_livelihoods",
  "urban_infrastructure",
  "public_service_delivery",
];

// Returns the same public shape as the read endpoints (no reporter_id, with
// can_delete) so a client can act on the response it just received without
// re-fetching. `viewer` is absent for anonymous submissions, which stay
// unowned and therefore undeletable.
export async function createChallenge(
  input: ChallengeCreateInput,
  viewer?: Viewer,
): Promise<PublicChallenge> {
  const id = randomUUID();
  const reference = `LN-${id.slice(0, 8).toUpperCase()}`;
  const analysis = await analyse(input);
  const created = await createChallengeRecord({
    id,
    reference,
    status: "received",
    reporterId: viewer?.id ?? null,
    input,
    analysis,
  });
  return toPublicChallenge(created, { supportCount: 0, supported: false, viewer });
}

// The reader-facing shape: reporter_id is stripped (it is the submitter's
// account id, not report data) and replaced by can_delete, which answers the
// only question the UI actually has about it.
export type PublicChallenge = Omit<ChallengeRecord, "reporter_id"> & {
  support_count: number;
  supported: boolean;
  can_delete: boolean;
};

export interface Viewer {
  id: string;
  role: string;
}

// A report may be removed by the account that filed it, or by an admin.
// Deliberately NOT by name/phone match: those fields are self-declared free
// text on an endpoint that accepts anonymous submissions, so trusting them
// would let anyone delete another citizen's report by typing their number.
function canDelete(reporterId: string | null, viewer?: Viewer): boolean {
  if (!viewer) return false;
  if (viewer.role === "admin") return true;
  return reporterId !== null && reporterId === viewer.id;
}

function toPublicChallenge(
  challenge: ChallengeRecord,
  extras: { supportCount: number; supported: boolean; viewer?: Viewer },
): PublicChallenge {
  const { reporter_id, ...rest } = challenge;
  return {
    ...rest,
    support_count: extras.supportCount,
    supported: extras.supported,
    can_delete: canDelete(reporter_id, extras.viewer),
  };
}

export async function listChallenges(
  filters: { domain?: string; district?: string; mine?: boolean },
  viewer?: Viewer
): Promise<PublicChallenge[]> {
  // `mine` is only meaningful for a signed-in caller: ownership lives in
  // reporter_id, which anonymous submissions never set. An anonymous request
  // therefore owns nothing and gets an empty list rather than the full feed.
  const { mine, ...listFilters } = filters;
  if (mine && !viewer) return [];
  const challenges = await listChallengesFromRepo(
    mine ? { ...listFilters, reporterId: viewer!.id } : listFilters,
  );
  const results = await Promise.all(
    challenges.map(async (c) => {
      const [supportCount, userSupport] = await Promise.all([
        db.support.count({ where: { challengeId: c.id } }),
        viewer
          ? db.support.findUnique({ where: { userId_challengeId: { userId: viewer.id, challengeId: c.id } } })
          : null,
      ]);
      return toPublicChallenge(c, { supportCount, supported: !!userSupport, viewer });
    })
  );
  return results;
}

export async function getChallenge(
  challengeId: string,
  viewer?: Viewer
): Promise<PublicChallenge> {
  const challenge = await findChallengeById(challengeId);
  if (!challenge) throw new NotFoundError("Challenge not found");

  const [supportCount, userSupport] = await Promise.all([
    db.support.count({ where: { challengeId } }),
    viewer
      ? db.support.findUnique({ where: { userId_challengeId: { userId: viewer.id, challengeId } } })
      : null,
  ]);

  return toPublicChallenge(challenge, { supportCount, supported: !!userSupport, viewer });
}

// Removes a report the viewer filed, along with its evidence. Media assets,
// their AI analyses, and supports go with it via ON DELETE CASCADE; the
// uploaded files are unlinked from disk afterwards.
export async function deleteChallenge(challengeId: string, viewer: Viewer): Promise<void> {
  const challenge = await findChallengeForDeletion(challengeId);
  if (!challenge) throw new NotFoundError("Challenge not found");

  if (!canDelete(challenge.reporterId, viewer)) {
    // Same message whether the report belongs to someone else or predates
    // ownership tracking — a 403 that distinguishes them would confirm who
    // filed what.
    throw new ForbiddenError("You can only delete reports you filed");
  }

  // A claimed report is no longer just the reporter's: a faculty team has
  // built a project, tasks, and possibly funding on top of it. Withdrawing it
  // is a review decision, not a self-service delete.
  if (challenge.projectId) {
    throw new HttpError(
      409,
      "This report has been claimed by a project team and can no longer be deleted. Ask a reviewer to withdraw it.",
    );
  }

  await db.$transaction(async (tx) => {
    // Written before the delete so the audit trail outlives the report.
    await recordAuditEvent(tx, {
      entityType: "challenge",
      entityId: challengeId,
      eventType: "deleted",
      actorId: viewer.id,
      payload: {
        reference: challenge.reference,
        title: challenge.title,
        deleted_by_role: viewer.role,
        media_count: challenge.storagePaths.length,
      },
    });
    await deleteChallengeRecord(tx, challengeId);
  });

  // After the transaction commits: an unlinked file cannot be recovered, and
  // a failure here must not roll back a delete the user already saw succeed.
  for (const storagePath of challenge.storagePaths) {
    try {
      await deleteFile(storagePath);
    } catch (error) {
      logger.warn(
        { challengeId, storagePath, err: error instanceof Error ? error.message : String(error) },
        "could not remove evidence file for a deleted report",
      );
    }
  }
}

export async function supportChallenge(challengeId: string, userId: string): Promise<void> {
  const challenge = await findChallengeById(challengeId);
  if (!challenge) throw new NotFoundError("Challenge not found");

  await db.support.upsert({
    where: { userId_challengeId: { userId, challengeId } },
    create: { userId, challengeId },
    update: {},
  });
}

export async function unsupportChallenge(challengeId: string, userId: string): Promise<void> {
  const challenge = await findChallengeById(challengeId);
  if (!challenge) throw new NotFoundError("Challenge not found");

  try {
    await db.support.delete({
      where: { userId_challengeId: { userId, challengeId } },
    });
  } catch {
    // Ignore if not supported
  }
}
