import { z } from "zod";

// Ported from backend/app/schemas/marketplace.py.
export const OFFER_TYPES = [
  "funding",
  "mentorship",
  "lab_access",
  "equipment",
  "co_development",
] as const;
export type OfferType = (typeof OFFER_TYPES)[number];

export const partnerCreateSchema = z.object({
  name: z.string().min(2).max(180),
  sector: z.string().min(2).max(100),
  capabilities: z.array(z.string()).max(20).default([]),
  contribution_types: z.array(z.enum(OFFER_TYPES)).max(10).default([]),
  districts: z.array(z.string()).max(30).default([]),
  website: z.string().url().nullable().optional(),
});
export type PartnerCreateInput = z.infer<typeof partnerCreateSchema>;

export const offerCreateSchema = z.object({
  project_id: z.string(),
  offer_type: z.enum(OFFER_TYPES),
  title: z.string().min(3).max(180),
  details: z.string().min(3).max(3000),
  amount: z.number().int().min(0).default(0),
  mentorship_hours: z.number().int().min(0).max(10000).default(0),
});
export type OfferCreateInput = z.infer<typeof offerCreateSchema>;

export const partnersQuerySchema = z.object({
  sector: z.string().max(100).optional(),
});

export const offersQuerySchema = z.object({
  project_id: z.string().optional(),
});
