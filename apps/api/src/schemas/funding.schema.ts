import { z } from "zod";

// Ported from backend/app/schemas/marketplace.py's pledge/tranche models.
export const pledgeCreateSchema = z.object({
  amount: z.number().int().gt(0).max(100_000_000),
  pledger_name: z.string().min(2).max(180),
  pledger_email: z.string().email().nullable().optional(),
  partner_id: z.string().nullable().optional(),
  create_payment_link: z.boolean().default(false),
});
export type PledgeCreateInput = z.infer<typeof pledgeCreateSchema>;

export const trancheCreateSchema = z.object({
  milestone_id: z.string(),
  amount: z.number().int().gt(0),
});
export type TrancheCreateInput = z.infer<typeof trancheCreateSchema>;

export const paymentProofSchema = z.object({
  reference: z.string().min(3).max(180),
  paid_amount: z.number().int().gt(0),
});
export type PaymentProofInput = z.infer<typeof paymentProofSchema>;

export const paymentProofDecisionSchema = z.object({
  approve: z.boolean(),
});

export const trancheDecisionSchema = z.object({
  approve: z.boolean(),
  proof_reference: z.string().max(180).nullable().optional(),
});
export type TrancheDecisionInput = z.infer<typeof trancheDecisionSchema>;
