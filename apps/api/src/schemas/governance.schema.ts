import { z } from "zod";

// Ported from backend/app/schemas/governance.py.
export const incubationCreateSchema = z.object({
  venture_name: z.string().min(3).max(180),
  executive_summary: z.string().min(20).max(5000),
  readiness_level: z.number().int().min(1).max(9),
  intellectual_property_status: z.string().min(2).max(80),
  funding_required: z.number().int().min(0).default(0),
  target_incubator: z.string().max(180).nullable().optional(),
  submit: z.boolean().default(false),
});
export type IncubationCreateInput = z.infer<typeof incubationCreateSchema>;

export const auditQuerySchema = z.object({
  entity_type: z.string().max(40).optional(),
  entity_id: z.string().optional(),
});
