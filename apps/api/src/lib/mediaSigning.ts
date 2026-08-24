import { createHmac, timingSafeEqual } from "node:crypto";
import { mediaSigningSecret } from "../config";

// Replaces Supabase Storage's signed URLs (backend/app/services/media.py's
// create_access_url): an HMAC over mediaId+expiry, verified on the serving
// route (see routes/media.routes.ts).
export function signMediaToken(mediaId: string, expiresAt: number): string {
  return createHmac("sha256", mediaSigningSecret).update(`${mediaId}:${expiresAt}`).digest("hex");
}

const HEX_64 = /^[0-9a-f]{64}$/i;

export function verifyMediaToken(mediaId: string, expiresAt: number, token: string): boolean {
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;
  // Buffer.from(str, "hex") silently ignores a trailing odd character instead
  // of throwing, so e.g. a 65-char string decodes to the same 32 bytes as its
  // valid 64-char prefix — reject anything that isn't exactly a 64-char hex
  // string (sha256 hex digest length) before decoding.
  if (!HEX_64.test(token)) return false;
  const expected = Buffer.from(signMediaToken(mediaId, expiresAt), "hex");
  const provided = Buffer.from(token, "hex");
  if (expected.length !== provided.length) return false;
  return timingSafeEqual(expected, provided);
}
