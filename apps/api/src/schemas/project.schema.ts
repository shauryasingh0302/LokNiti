import { z } from "zod";

// Ported from backend/app/schemas/project.py.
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

export const projectCreateSchema = z.object({
  challenge_id: z.string(),
  title: z.string().min(5).max(180),
  institution: z.string().min(2).max(180),
  faculty_lead: z.string().min(2).max(120),
  student_team: z.array(z.string()).min(1).max(12),
  academic_credits: z.number().int().min(1).max(40).default(4),
  requested_budget: z.number().int().min(0).default(0),
});
export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;

export const stageUpdateSchema = z.object({
  stage: z.enum(PROJECT_STAGES),
});

export const milestoneVerificationSchema = z.object({
  payment_reference: z.string().max(120).nullable().optional(),
});

export const taskCreateSchema = z.object({
  title: z.string().min(3).max(180),
  description: z.string().max(2000).nullable().optional(),
  assignee: z.string().max(180).nullable().optional(),
  due_date: z.string().nullable().optional(),
});
export type TaskCreateInput = z.infer<typeof taskCreateSchema>;

export const taskUpdateSchema = z.object({
  status: z.enum(TASK_STATUSES),
});

export const creditMappingCreateSchema = z.object({
  student_name: z.string().min(2).max(120),
  student_identifier: z.string().max(120).nullable().optional(),
  credits: z.number().int().min(1).max(40),
  learning_hours: z.number().int().min(15).max(1600),
  nep_level: z.string().min(1).max(30).default("6"),
});
export type CreditMappingCreateInput = z.infer<typeof creditMappingCreateSchema>;

export const messageCreateSchema = z.object({
  body: z.string().min(1).max(4000),
});
export type MessageCreateInput = z.infer<typeof messageCreateSchema>;

export const priorArtQuerySchema = z.object({
  query: z.string().min(3).max(300),
});
