export const config = {
  // Server configuration
  port: process.env.PORT || 4000,
  env: process.env.NODE_ENV || "development",
  logLevel: process.env.LOG_LEVEL || "info",

  // OAuth providers
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",

  githubClientId: process.env.GITHUB_CLIENT_ID || "",
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET || "",

  // Better Auth configuration
  betterAuthSecret: process.env.BETTER_AUTH_SECRET || "",

  // Email service (Resend)
  resendApiKey: process.env.RESEND_API_KEY || "",

  resendFromEmail: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev",

  // Application URLs
  nextPublicApiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000", // Backend/API base URL

  nextPublicAppUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000", // Frontend application URL

  // Media storage (ported from backend/app/core/config.py's Supabase Storage
  // settings). The source backend stored uploads in Supabase Storage; this
  // stack has no Supabase project configured anywhere else, so uploads are
  // stored on local disk instead — same size/type limits, different backend.
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 25,
  transcriptionProvider: process.env.TRANSCRIPTION_PROVIDER || "none",
  uploadsDir: process.env.UPLOADS_DIR || "uploads",

  // Razorpay (ported from backend/app/core/config.py). Left unset in dev —
  // create_pledge falls back to "awaiting_payment_configuration" and the
  // webhook route responds 503, matching the source's behavior when these
  // are missing rather than requiring a real Razorpay account for local dev.
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
};

// Signs/verifies time-limited media access URLs (replaces Supabase Storage's
// signed URLs). Falls back to the auth secret so no extra env var is required
// in dev; set MEDIA_SIGNING_SECRET explicitly in production deployments that
// want to rotate it independently of the auth secret.
export const mediaSigningSecret =
  process.env.MEDIA_SIGNING_SECRET || config.betterAuthSecret || "dev-media-signing-secret";

// Whether OAuth providers have real credentials configured. Used to avoid
// registering a provider with empty client id/secret (which throws at runtime).
export const isGoogleConfigured = Boolean(
  config.googleClientId && config.googleClientSecret,
);
export const isGithubConfigured = Boolean(
  config.githubClientId && config.githubClientSecret,
);

export const isProduction = config.env === "production";
export const isTest = config.env === "test";

// Fail fast on missing critical secrets instead of silently booting with an
// empty secret (which makes every session token forgeable).
if (!config.betterAuthSecret) {
  const message =
    "BETTER_AUTH_SECRET is not set. Generate one with `openssl rand -base64 32`.";
  if (isProduction) {
    throw new Error(message);
  } else {
    // eslint-disable-next-line no-console
    console.warn(`[config] ${message}`);
  }
}
