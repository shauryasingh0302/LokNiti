import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import db from "@repo/database";
import {
  config,
  isGithubConfigured,
  isGoogleConfigured,
  isProduction,
  isTest,
} from "../config";
import { sendPasswordResetEmail, sendVerificationEmail } from "./email";

// Register only providers that actually have credentials. Passing empty
// client id/secret registers a broken provider that errors on use.
const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {};

if (isGoogleConfigured) {
  socialProviders.google = {
    clientId: config.googleClientId,
    clientSecret: config.googleClientSecret,
  };
}
if (isGithubConfigured) {
  socialProviders.github = {
    clientId: config.githubClientId,
    clientSecret: config.githubClientSecret,
  };
}

export const auth = betterAuth({
  logger: {
    level: "debug",
  },
  database: prismaAdapter(db, {
    provider: "postgresql",
    transaction: false,
  }),
  appName: "LokNiti",
  baseURL: config.nextPublicApiUrl,
  basePath: "/api/auth",
  secret: config.betterAuthSecret,
  user: {
    // Ported from the FastAPI backend's UserRole/UserProfile (see
    // backend/app/schemas/auth.py). role is deliberately input:false: the
    // source backend accepted a "requested_role" at sign-up but always
    // activated the account as "citizen" regardless, requiring separate
    // elevation — client-settable roles at sign-up would let anyone
    // self-assign "admin"/"government". district and institution are plain
    // profile fields, same as the source's SignUpRequest.
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "citizen",
        input: false,
      },
      district: {
        type: "string",
        required: false,
        input: true,
      },
      institution: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: isProduction || isTest,
    sendResetPassword: async ({ user, url }) => {
      // Fire-and-forget: avoids leaking account existence via response timing.
      void sendPasswordResetEmail({
        email: user.email,
        resetUrl: url,
      });
    },
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
    revokeSessionsOnPasswordReset: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail({
        email: user.email,
        verificationUrl: url,
      });
    },
  },
  session: {
    expiresIn: 7 * 24 * 60 * 60, // Session expires after 7 days
    updateAge: 24 * 60 * 60, // Session update after one day
  },
  databaseHooks: {
    session: {
      create: {
        // users.banned/banReason/banExpires existed but nothing read them, so a
        // banned user could still sign in. Blocking session creation covers
        // every entry point (credentials, OAuth callback, verification
        // auto-sign-in) in one place. BANNED_USER is better-auth's own code for
        // this, so the response stays the same if the admin plugin is added.
        before: async (session) => {
          const user = await db.user.findUnique({
            where: { id: session.userId },
            select: { banned: true, banExpires: true },
          });
          if (!user?.banned) return;
          const banLifted = user.banExpires && user.banExpires <= new Date();
          if (banLifted) {
            await db.user.update({
              where: { id: session.userId },
              data: { banned: false, banReason: null, banExpires: null },
            });
            return;
          }
          throw new APIError("FORBIDDEN", {
            code: "BANNED_USER",
            message: "You have been banned from this application",
          });
        },
      },
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      // OAuth providers verify email ownership themselves, so a Google/GitHub
      // sign-in can link to an existing email/password account on sight.
      trustedProviders: ["google", "github"],
    },
  },
  socialProviders,
  trustedOrigins: [config.nextPublicAppUrl],
  rateLimit: {
    // Off in tests so a fast-firing suite doesn't trip it non-deterministically.
    window: 60,
    max: 1000,
    enabled: !isTest,
  },
  advanced: {
    useSecureCookies: isProduction,
  },
});

export type Session = typeof auth.$Infer.Session;
