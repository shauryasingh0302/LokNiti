import { api } from "./client";
import type { GovernmentDashboard, ImpactSummary } from "./types";

export function publicScorecard() {
  return api.get<ImpactSummary>("/api/dashboard/public-scorecard");
}

export function governmentDashboard() {
  return api.get<GovernmentDashboard>("/api/dashboard/government");
}
