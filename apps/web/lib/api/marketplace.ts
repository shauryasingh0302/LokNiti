import { api } from "./client";
import type { Offer, OfferCreateInput, Partner, PartnerCreateInput } from "./types";

export function listPartners(sector?: string) {
  const qs = sector ? `?sector=${encodeURIComponent(sector)}` : "";
  return api.get<Partner[]>(`/api/marketplace/partners${qs}`);
}

export function registerPartner(input: PartnerCreateInput) {
  return api.post<Partner>("/api/marketplace/partners", input);
}

export function listOffers(projectId?: string) {
  const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
  return api.get<Offer[]>(`/api/marketplace/offers${qs}`);
}

export function createOffer(partnerId: string, input: OfferCreateInput) {
  return api.post<Offer>(`/api/marketplace/partners/${partnerId}/offers`, input);
}
