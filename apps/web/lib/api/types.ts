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

export const PROJECT_STAGES = [
  "proposal",
  "design",
  "procurement",
  "prototype",
  "field_pilot",
  "verification",
  "completed",
] as const;
export type ProjectStage = (typeof PROJECT_STAGES)[number];

export const TASK_STATUSES = ["todo", "in_progress", "blocked", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const OFFER_TYPES = [
  "funding",
  "mentorship",
  "lab_access",
  "equipment",
  "co_development",
] as const;
export type OfferType = (typeof OFFER_TYPES)[number];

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
  /** True when the signed-in viewer filed this report (or is an admin). */
  can_delete?: boolean;
  support_count?: number;
  supported?: boolean;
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
  sender_role: string | null;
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

export interface PriorArtResult {
  title: string;
  authors: string[];
  year: number | null;
  source: string;
  url: string;
  identifier: string | null;
}

export interface PriorArtSearch {
  id: string;
  project_id: string;
  query: string;
  results: PriorArtResult[];
  provider_status: string;
  patent_search_url: string;
  created_at: string;
}

export interface Workspace {
  project: Project;
  tasks: ProjectTask[];
  credits: CreditMapping[];
  messages: ProjectMessage[];
  prior_art_searches: PriorArtSearch[];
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

export interface Tranche {
  id: string;
  pledge_id: string;
  milestone_id: string;
  amount: number;
  status: string;
  proof_reference: string | null;
  created_at: string;
}

export interface Partner {
  id: string;
  name: string;
  sector: string;
  capabilities: string[];
  contribution_types: string[];
  districts: string[];
  website: string | null;
  verified: boolean;
  created_at: string;
}

export interface Offer {
  id: string;
  partner_id: string;
  partner_name: string;
  project_id: string;
  offer_type: string;
  title: string;
  details: string;
  amount: number;
  mentorship_hours: number;
  status: string;
  created_at: string;
}

export interface IncubationPackage {
  id: string;
  project_id: string;
  venture_name: string;
  executive_summary: string;
  readiness_level: number;
  intellectual_property_status: string;
  funding_required: number;
  target_incubator: string | null;
  submit: boolean;
  status: string;
  submitted_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SchemeMatch {
  id: string;
  project_id: string;
  scheme_code: string;
  scheme_name: string;
  ministry: string;
  match_score: number;
  rationale: string;
  source_url: string;
  created_at: string;
}

export interface AuditEvent {
  id: string;
  entity_type: string;
  entity_id: string;
  event_type: string;
  actor_id: string | null;
  payload: Record<string, unknown>;
  created_at: string;
}

// AI analysis of one media asset, produced by the backend's configured
// provider (Groq today). An assessment, never a forensic verdict — see
// apps/api/src/services/ai.
export interface MediaAnalysis {
  media_id: string;
  provider: string;
  model: string;
  /** "completed" | "failed" | "skipped" */
  status: string;
  /** A Domain value, not free text. */
  category: string | null;
  severity: string | null;
  confidence: number | null;
  priority_score: number | null;
  /** "likely_authentic" | "potentially_manipulated" | "uncertain" */
  authenticity: string | null;
  duplicate_likelihood: number | null;
  failure_reason: string | null;
  observations: string[];
  is_civic_issue: boolean | null;
  summary: string | null;
  subcategory: string | null;
  analyzed_at: string;
  /** Only returned to reviewer roles. */
  raw_result?: unknown;
}

export interface MediaAsset {
  id: string;
  challenge_id: string;
  original_filename: string | null;
  mime_type: string | null;
  media_type: string;
  size_bytes: number;
  content_hash: string | null;
  exif_data: Record<string, unknown>;
  authenticity_status: string;
  transcription_status: string;
  transcript: string | null;
  transcript_language: string | null;
  created_at: string;
  analysis?: MediaAnalysis | null;
}

export interface MediaAccess {
  url: string;
  expires_in: number;
}

export interface TranscriptionResult {
  media_id: string;
  status: string;
  transcript: string | null;
  language: string | null;
  message: string | null;
}

export interface OtpRequestResult {
  otp_id: string;
  expires_at: string;
  delivery_status: string;
  development_code: string | null;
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

// --- Mutation payload types -------------------------------------------------

export interface ChallengeCreateInput {
  title: string;
  description: string;
  language?: string;
  reporter_name?: string | null;
  reporter_phone?: string | null;
  location: { district: string; locality: string; latitude?: number | null; longitude?: number | null };
  media_urls?: string[];
}

export interface ChallengeReviewInput {
  decision: "approve" | "reject" | "merge_duplicate";
  notes: string;
  duplicate_of?: string | null;
}

export interface ProjectCreateInput {
  challenge_id: string;
  title: string;
  institution: string;
  faculty_lead: string;
  student_team: string[];
  academic_credits?: number;
  requested_budget?: number;
}

export interface TaskCreateInput {
  title: string;
  description?: string | null;
  assignee?: string | null;
  due_date?: string | null;
}

export interface CreditMappingCreateInput {
  student_name: string;
  student_identifier?: string | null;
  credits: number;
  learning_hours: number;
  nep_level?: string;
}

export interface PartnerCreateInput {
  name: string;
  sector: string;
  capabilities?: string[];
  contribution_types?: OfferType[];
  districts?: string[];
  website?: string | null;
}

export interface OfferCreateInput {
  project_id: string;
  offer_type: OfferType;
  title: string;
  details: string;
  amount?: number;
  mentorship_hours?: number;
}

export interface PledgeCreateInput {
  amount: number;
  pledger_name: string;
  pledger_email?: string | null;
  partner_id?: string | null;
  create_payment_link?: boolean;
}

export interface PaymentProofInput {
  reference: string;
  paid_amount: number;
}

export interface TrancheCreateInput {
  milestone_id: string;
  amount: number;
}

export interface TrancheDecisionInput {
  approve: boolean;
  proof_reference?: string | null;
}

export interface IncubationCreateInput {
  venture_name: string;
  executive_summary: string;
  readiness_level: number;
  intellectual_property_status: string;
  funding_required?: number;
  target_incubator?: string | null;
  submit?: boolean;
}

export interface FieldVerificationCreateInput {
  otp_id: string;
  otp: string;
  media_asset_id: string;
  latitude: number;
  longitude: number;
  notes?: string | null;
}
