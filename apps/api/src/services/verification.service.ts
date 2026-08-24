import db from "@repo/database";
import { config } from "../config";
import { HttpError, NotFoundError } from "../lib/errors";
import { haversineKm } from "../lib/geo";
import { recordAuditEvent } from "../repositories/audit.repository";
import { createNotification } from "../repositories/notifications.repository";
import {
  createDeploymentVerification,
  createOtp,
  findOtp,
  generateOtpCode,
  generateSalt,
  hashOtpCode,
  incrementOtpAttempts,
  markOtpConsumed,
} from "../repositories/verification.repository";
import { getProject } from "./projects.service";
import type { ProjectRecord } from "../repositories/projects.repository";
import type { FieldVerificationCreateInput } from "../schemas/verification.schema";

// Ported from backend/app/services/verification.py.

export interface OtpRequestResult {
  otp_id: string;
  expires_at: Date;
  delivery_status: string;
  development_code: string | null;
}

export async function requestOtp(
  projectId: string,
  actor: { id: string },
): Promise<OtpRequestResult> {
  const code = generateOtpCode();
  const salt = generateSalt();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const isDevelopment = config.env === "development";

  return db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundError("Project not found");

    const deliveryStatus = isDevelopment ? "local_delivery" : "awaiting_sms_provider";
    const otp = await createOtp(tx, {
      projectId,
      requestedById: actor.id,
      codeHash: hashOtpCode(code, salt),
      salt,
      expiresAt,
      deliveryStatus,
    });

    await recordAuditEvent(tx, {
      entityType: "project",
      entityId: projectId,
      eventType: "verification_otp_requested",
      actorId: actor.id,
      payload: { otp_id: otp.id, delivery_status: deliveryStatus },
    });

    return {
      otp_id: otp.id,
      expires_at: expiresAt,
      delivery_status: deliveryStatus,
      development_code: isDevelopment ? code : null,
    };
  });
}

export async function verifyDeployment(
  projectId: string,
  data: FieldVerificationCreateInput,
  actor: { id: string; name: string; role: string },
): Promise<ProjectRecord> {
  // Phase 1: validate + record the attempt. This MUST commit independently
  // of the rest of the flow — the source backend explicitly commits the
  // attempt-increment before raising on a wrong code (`session.commit()`
  // then `raise`), so the 5-attempt lockout survives failed guesses. Doing
  // this inside a single all-or-nothing $transaction with the rest of the
  // verification would roll the increment back on every wrong guess,
  // silently defeating the rate limit.
  const { project, otp, codeIsCorrect } = await db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id: projectId } });
    const otp = await findOtp(tx, data.otp_id);
    if (!project || !otp || otp.projectId !== projectId || otp.requestedById !== actor.id) {
      throw new NotFoundError("Verification request not found");
    }
    if (otp.consumed || otp.expiresAt < new Date()) {
      throw new HttpError(410, "Verification code has expired");
    }
    if (otp.attempts >= 5) {
      throw new HttpError(429, "Too many verification attempts");
    }

    await incrementOtpAttempts(tx, otp.id);
    return { project, otp, codeIsCorrect: hashOtpCode(data.otp, otp.salt) === otp.codeHash };
  });

  if (!codeIsCorrect) {
    throw new HttpError(400, "Incorrect verification code");
  }

  // Phase 2: the actual verification side effects, atomic as a group.
  await db.$transaction(async (tx) => {
    const media = await tx.mediaAsset.findUnique({ where: { id: data.media_asset_id } });
    if (!media || media.challengeId !== project.challengeId || media.mediaType !== "image") {
      throw new HttpError(422, "A challenge-linked verification photo is required");
    }
    if (media.authenticityStatus === "suspicious" || media.authenticityStatus === "duplicate_evidence") {
      throw new HttpError(409, "Verification photo failed authenticity checks");
    }

    const challenge = await tx.challenge.findUniqueOrThrow({ where: { id: project.challengeId } });
    let distance: number | null = null;
    if (challenge.latitude != null && challenge.longitude != null) {
      distance = haversineKm(challenge.latitude, challenge.longitude, data.latitude, data.longitude);
      if (distance > 2) {
        throw new HttpError(
          409,
          `Verification is ${distance.toFixed(1)} km from the challenge location`,
        );
      }
    }

    await markOtpConsumed(tx, otp.id);
    const verification = await createDeploymentVerification(tx, {
      projectId,
      validatorName: actor.name,
      validatorRole: actor.role,
      photoUrl: media.storagePath,
      mediaAssetId: media.id,
      latitude: data.latitude,
      longitude: data.longitude,
      distanceFromChallengeKm: distance,
      notes: data.notes ?? null,
    });

    await tx.project.update({
      where: { id: projectId },
      data: { deploymentVerified: true, stage: "completed" },
    });
    await tx.challenge.update({ where: { id: project.challengeId }, data: { status: "resolved" } });

    await recordAuditEvent(tx, {
      entityType: "project",
      entityId: projectId,
      eventType: "deployment_verified",
      actorId: actor.id,
      payload: {
        verification_id: verification.id,
        media_hash: media.contentHash,
        distance_km: distance !== null ? Math.round(distance * 1000) / 1000 : null,
      },
    });

    if (project.facultyOwnerId) {
      await createNotification(tx, {
        userId: project.facultyOwnerId,
        eventType: "deployment_verified",
        title: "Deployment verified",
        body: `${project.title} was verified in the field by ${actor.name}.`,
      });
    }
  });

  return getProject(projectId);
}
