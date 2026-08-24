import db from "@repo/database";

// Ported from backend/app/api/routes/dashboard.py.

function countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const k = key(item);
    counts[k] = (counts[k] ?? 0) + 1;
  }
  return counts;
}

export interface ImpactSummary {
  challenges_reported: number;
  verified_solutions: number;
  active_student_teams: number;
  funds_pledged: number;
  resolution_rate: number;
  challenges_by_domain: Record<string, number>;
  projects_by_stage: Record<string, number>;
}

export async function publicScorecard(): Promise<ImpactSummary> {
  const [challenges, projects, pledges] = await Promise.all([
    db.challenge.findMany({ select: { status: true, domain: true } }),
    db.project.findMany({ select: { stage: true } }),
    db.fundingPledge.findMany({ select: { amount: true } }),
  ]);

  const resolved = challenges.filter((c) => c.status === "resolved").length;
  // The source backend sums Milestone.amount_pledged here, but nothing in
  // the codebase ever sets that field (tranches/pledges live in separate
  // tables), so it's always 0 — a latent bug. Using the real pledged amount
  // from FundingPledge instead, matching what "funds pledged" should mean
  // and what the government dashboard's pledged_amount already computes.
  const fundsPledged = pledges.reduce((sum, p) => sum + p.amount, 0);

  return {
    challenges_reported: challenges.length,
    verified_solutions: resolved,
    active_student_teams: projects.filter((p) => p.stage !== "completed").length,
    funds_pledged: fundsPledged,
    resolution_rate: challenges.length > 0 ? Math.round((resolved / challenges.length) * 1000) / 10 : 0,
    challenges_by_domain: countBy(challenges, (c) => c.domain),
    projects_by_stage: countBy(projects, (p) => p.stage),
  };
}

export interface GovernmentDashboard {
  challenges_reported: number;
  verified_solutions: number;
  active_projects: number;
  pending_reviews: number;
  pending_verifications: number;
  pledged_amount: number;
  paid_amount: number;
  released_tranches: number;
  challenges_by_domain: Record<string, number>;
  challenges_by_district: Record<string, number>;
  projects_by_stage: Record<string, number>;
  funding_by_status: Record<string, number>;
}

export async function governmentDashboard(): Promise<GovernmentDashboard> {
  const [challenges, projects, pledges, releasedTranches] = await Promise.all([
    db.challenge.findMany({ select: { status: true, domain: true, district: true, reviewStatus: true } }),
    db.project.findMany({ select: { stage: true, deploymentVerified: true } }),
    db.fundingPledge.findMany({ select: { amount: true, paidAmount: true, status: true } }),
    db.trancheRelease.count({ where: { status: "released" } }),
  ]);

  return {
    challenges_reported: challenges.length,
    verified_solutions: challenges.filter((c) => c.status === "resolved").length,
    active_projects: projects.filter((p) => p.stage !== "completed").length,
    pending_reviews: challenges.filter((c) => c.reviewStatus === "pending").length,
    pending_verifications: projects.filter((p) => p.stage === "verification" && !p.deploymentVerified)
      .length,
    pledged_amount: pledges.reduce((sum, p) => sum + p.amount, 0),
    paid_amount: pledges.reduce((sum, p) => sum + p.paidAmount, 0),
    released_tranches: releasedTranches,
    challenges_by_domain: countBy(challenges, (c) => c.domain),
    challenges_by_district: countBy(challenges, (c) => c.district),
    projects_by_stage: countBy(projects, (p) => p.stage),
    funding_by_status: countBy(pledges, (p) => p.status),
  };
}
