import { randomUUID } from "node:crypto";
import { NotFoundError } from "../lib/errors";
import { haversineKm } from "../lib/geo";
import {
  createChallengeRecord,
  findChallengeById,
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

export async function createChallenge(input: ChallengeCreateInput): Promise<ChallengeRecord> {
  const id = randomUUID();
  const reference = `LN-${id.slice(0, 8).toUpperCase()}`;
  const analysis = await analyse(input);
  return createChallengeRecord({ id, reference, status: "received", input, analysis });
}

export async function listChallenges(filters: {
  domain?: string;
  district?: string;
}): Promise<ChallengeRecord[]> {
  return listChallengesFromRepo(filters);
}

export async function getChallenge(challengeId: string): Promise<ChallengeRecord> {
  const challenge = await findChallengeById(challengeId);
  if (!challenge) throw new NotFoundError("Challenge not found");
  return challenge;
}
