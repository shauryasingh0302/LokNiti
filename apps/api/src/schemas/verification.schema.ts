import { z } from "zod";

// Ported from backend/app/schemas/governance.py.
export const fieldVerificationCreateSchema = z.object({
  otp_id: z.string(),
  otp: z.string().regex(/^\d{6}$/),
  media_asset_id: z.string(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  notes: z.string().max(2000).nullable().optional(),
});
export type FieldVerificationCreateInput = z.infer<typeof fieldVerificationCreateSchema>;
