import { pbkdf2Sync, randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "@repo/database";

// Ported from backend/app/services/verification.py.
export function generateOtpCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function generateSalt(): string {
  return randomBytes(16).toString("hex");
}

// Matches Python's hashlib.pbkdf2_hmac("sha256", code, bytes.fromhex(salt),
// 120_000) — sha256's default digest length (32 bytes) is used as dklen.
export function hashOtpCode(code: string, saltHex: string): string {
  return pbkdf2Sync(code, Buffer.from(saltHex, "hex"), 120_000, 32, "sha256").toString("hex");
}

export interface CreateOtpParams {
  projectId: string;
  requestedById: string;
  codeHash: string;
  salt: string;
  expiresAt: Date;
  deliveryStatus: string;
}

export async function createOtp(tx: Prisma.TransactionClient, params: CreateOtpParams) {
  return tx.verificationOtp.create({
    data: {
      projectId: params.projectId,
      requestedById: params.requestedById,
      codeHash: params.codeHash,
      salt: params.salt,
      expiresAt: params.expiresAt,
      attempts: 0,
      consumed: false,
      deliveryStatus: params.deliveryStatus,
    },
  });
}

export async function findOtp(tx: Prisma.TransactionClient, otpId: string) {
  return tx.verificationOtp.findUnique({ where: { id: otpId } });
}

export async function incrementOtpAttempts(tx: Prisma.TransactionClient, otpId: string) {
  await tx.verificationOtp.update({ where: { id: otpId }, data: { attempts: { increment: 1 } } });
}

export async function markOtpConsumed(tx: Prisma.TransactionClient, otpId: string) {
  await tx.verificationOtp.update({ where: { id: otpId }, data: { consumed: true } });
}

export interface CreateDeploymentVerificationParams {
  projectId: string;
  validatorName: string;
  validatorRole: string;
  photoUrl: string;
  mediaAssetId: string;
  latitude: number;
  longitude: number;
  distanceFromChallengeKm: number | null;
  notes: string | null;
}

export async function createDeploymentVerification(
  tx: Prisma.TransactionClient,
  params: CreateDeploymentVerificationParams,
) {
  return tx.deploymentVerificationRecord.create({
    data: {
      projectId: params.projectId,
      validatorName: params.validatorName,
      validatorRole: params.validatorRole,
      photoUrl: params.photoUrl,
      mediaAssetId: params.mediaAssetId,
      latitude: params.latitude,
      longitude: params.longitude,
      distanceFromChallengeKm: params.distanceFromChallengeKm,
      notes: params.notes,
      otpVerified: true,
    },
  });
}
