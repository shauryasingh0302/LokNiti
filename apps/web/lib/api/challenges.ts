import { api } from "./client";
import type {
  Challenge,
  ChallengeCreateInput,
  ChallengeReviewInput,
  MediaAccess,
  MediaAnalysis,
  MediaAsset,
  ReviewQueueItem,
  TranscriptionResult,
} from "./types";

// `mine: true` returns only the reports filed by the signed-in account, matched
// on the server by reporter_id (the session that submitted them) — not by the
// self-declared reporter_name/reporter_phone on the report itself.
export function listChallenges(params?: {
  domain?: string;
  district?: string;
  mine?: boolean;
}) {
  const query = new URLSearchParams();
  if (params?.domain) query.set("domain", params.domain);
  if (params?.district) query.set("district", params.district);
  if (params?.mine) query.set("mine", "true");
  const qs = query.toString();
  return api.get<Challenge[]>(`/api/challenges${qs ? `?${qs}` : ""}`);
}

export function getChallenge(challengeId: string) {
  return api.get<Challenge>(`/api/challenges/${challengeId}`);
}

export function createChallenge(input: ChallengeCreateInput) {
  return api.post<Challenge>("/api/challenges", input);
}

export function deleteChallenge(challengeId: string) {
  return api.delete<void>(`/api/challenges/${challengeId}`);
}

export function reviewQueue() {
  return api.get<ReviewQueueItem[]>("/api/challenges/review-queue");
}

export function decideChallengeReview(challengeId: string, input: ChallengeReviewInput) {
  return api.post<Challenge>(`/api/challenges/${challengeId}/review`, input);
}

export function uploadChallengeMedia(challengeId: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return api.upload<MediaAsset>(`/api/challenges/${challengeId}/media`, formData);
}

export function listChallengeMedia(challengeId: string) {
  return api.get<MediaAsset[]>(`/api/challenges/${challengeId}/media`);
}

export function accessChallengeMedia(challengeId: string, mediaId: string) {
  return api.post<MediaAccess>(`/api/challenges/${challengeId}/media/${mediaId}/access`);
}

export function analyzeChallengeMedia(challengeId: string, mediaId: string) {
  return api.post<MediaAnalysis>(`/api/challenges/${challengeId}/media/${mediaId}/analyze`);
}

export function transcribeChallengeMedia(challengeId: string, mediaId: string) {
  return api.post<TranscriptionResult>(
    `/api/challenges/${challengeId}/media/${mediaId}/transcribe`,
  );
}

export function supportChallenge(challengeId: string) {
  return api.post<{ success: boolean }>(`/api/challenges/${challengeId}/support`);
}

export function unsupportChallenge(challengeId: string) {
  return api.delete<{ success: boolean }>(`/api/challenges/${challengeId}/support`);
}
