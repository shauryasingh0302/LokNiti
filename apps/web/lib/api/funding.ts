import { api } from "./client";
import type {
  PaymentProofInput,
  Pledge,
  PledgeCreateInput,
  SchemeMatch,
  Tranche,
  TrancheCreateInput,
  TrancheDecisionInput,
} from "./types";

export function createPledge(projectId: string, input: PledgeCreateInput) {
  return api.post<Pledge>(`/api/funding/projects/${projectId}/pledges`, input);
}

export function listPledges(projectId: string) {
  return api.get<Pledge[]>(`/api/funding/projects/${projectId}/pledges`);
}

export function submitPaymentProof(pledgeId: string, input: PaymentProofInput) {
  return api.post<Pledge>(`/api/funding/pledges/${pledgeId}/payment-proof`, input);
}

export function decidePaymentProof(pledgeId: string, approve: boolean) {
  return api.post<Pledge>(`/api/funding/pledges/${pledgeId}/payment-proof/decision`, { approve });
}

export function requestTranche(pledgeId: string, input: TrancheCreateInput) {
  return api.post<Tranche>(`/api/funding/pledges/${pledgeId}/tranches`, input);
}

export function listTranches(pledgeId: string) {
  return api.get<Tranche[]>(`/api/funding/pledges/${pledgeId}/tranches`);
}

export function decideTranche(pledgeId: string, trancheId: string, input: TrancheDecisionInput) {
  return api.post<Tranche>(
    `/api/funding/pledges/${pledgeId}/tranches/${trancheId}/decision`,
    input,
  );
}

export function runSchemeMatch(projectId: string) {
  return api.post<SchemeMatch[]>(`/api/funding/projects/${projectId}/scheme-matches`);
}

export function listSchemeMatches(projectId: string) {
  return api.get<SchemeMatch[]>(`/api/funding/projects/${projectId}/scheme-matches`);
}
