const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // response wasn't JSON — fall back to statusText
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
};

// Wire-format types (snake_case), matching apps/api's response shapes.
export const DOMAINS = [
  "education",
  "healthcare",
  "agriculture",
  "water_management",
  "sanitation",
  "environment",
  "rural_livelihoods",
  "accessibility",
  "urban_infrastructure",
  "public_service_delivery",
] as const;
export type Domain = (typeof DOMAINS)[number];

export interface Challenge {
  id: string;
  reference: string;
  title: string;
  description: string;
  language: string;
  reporter_name: string | null;
  reporter_phone: string | null;
  location: {
    district: string;
    locality: string;
    latitude: number | null;
    longitude: number | null;
  };
  media_urls: string[];
  status: string;
  analysis: {
    domain: Domain;
    priority_score: number;
    confidence: number;
    duplicate_of: string | null;
    needs_manual_review: boolean;
  };
  created_at: string;
  updated_at: string;
}

export interface ReviewQueueItem {
  challenge: Challenge;
  reason: string | null;
  review_status: string;
}

export interface Milestone {
  id: string;
  name: string;
  tranche_percent: number;
  amount_pledged: number;
  due_date: string | null;
  verified: boolean;
  payment_reference: string | null;
}

export interface Project {
  id: string;
  challenge_id: string;
  title: string;
  institution: string;
  faculty_lead: string;
  student_team: string[];
  academic_credits: number;
  requested_budget: number;
  stage: string;
  milestones: Milestone[];
  mentorship_hours: number;
  deployment_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectTask {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  assignee: string | null;
  due_date: string | null;
  status: string;
  created_at: string;
}

export interface ProjectMessage {
  id: string;
  project_id: string;
  sender_id: string | null;
  sender_name: string;
  body: string;
  created_at: string;
}

export interface CreditMapping {
  id: string;
  project_id: string;
  student_name: string;
  student_identifier: string | null;
  credits: number;
  learning_hours: number;
  nep_level: string;
  abc_status: string;
  abc_reference: string | null;
  created_at: string;
}

export interface Workspace {
  project: Project;
  tasks: ProjectTask[];
  credits: CreditMapping[];
  messages: ProjectMessage[];
  prior_art_searches: unknown[];
}

export interface Pledge {
  id: string;
  project_id: string;
  partner_id: string | null;
  pledger_name: string;
  pledger_email: string | null;
  amount: number;
  paid_amount: number;
  status: string;
  payment_link_url: string | null;
  proof_reference: string | null;
  created_at: string;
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

export interface NotificationItem {
  id: string;
  channel: string;
  event_type: string;
  title: string;
  body: string;
  read: boolean;
  delivery_status: string;
  created_at: string;
}
