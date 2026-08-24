import { createHmac, timingSafeEqual } from "node:crypto";
import db from "@repo/database";
import { config } from "../config";
import { ConflictError, HttpError, NotFoundError } from "../lib/errors";
import { recordAuditEvent } from "../repositories/audit.repository";
import {
  applyPaymentLinkResult,
  applyWebhookPaymentUpdate,
  committedTrancheTotal,
  createTranche,
  decidePaymentProofTx,
  findPledgeById,
  findPledgeByPaymentLinkId,
  listPledges as listPledgesFromRepo,
  listTranches as listTranchesFromRepo,
  submitPaymentProofTx,
  updatePledgeStatus,
  updateTrancheDecision,
  type PledgeRecord,
  type TrancheRecord,
} from "../repositories/funding.repository";
import type {
  PaymentProofInput,
  PledgeCreateInput,
  TrancheCreateInput,
  TrancheDecisionInput,
} from "../schemas/funding.schema";

// Ported from backend/app/services/funding.py.

const RAZORPAY_CONFIGURED = Boolean(config.razorpayKeyId && config.razorpayKeySecret);

export async function createPledge(
  projectId: string,
  input: PledgeCreateInput,
): Promise<PledgeRecord> {
  const project = await db.project.findUnique({ where: { id: projectId } });
  if (!project) throw new NotFoundError("Project not found");

  const created = await db.$transaction(async (tx) => {
    const row = await tx.fundingPledge.create({
      data: {
        projectId,
        partnerId: input.partner_id ?? null,
        pledgerName: input.pledger_name,
        pledgerEmail: input.pledger_email ?? null,
        amount: input.amount,
        paidAmount: 0,
        status: "pledged",
      },
    });
    await recordAuditEvent(tx, {
      entityType: "funding_pledge",
      entityId: row.id,
      eventType: "created",
      actorId: null,
      payload: { project_id: projectId, amount: input.amount },
    });
    return row;
  });

  if (!input.create_payment_link) {
    return findPledgeById(created.id) as Promise<PledgeRecord>;
  }

  if (!RAZORPAY_CONFIGURED) {
    return updatePledgeStatus(created.id, "awaiting_payment_configuration");
  }

  // Deliberately outside the transaction that created the pledge, mirroring
  // the source: the pledge row must exist and be visible before the outbound
  // Razorpay call, and the call itself shouldn't hold a DB transaction open.
  try {
    const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString(
      "base64",
    );
    const response = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: input.amount * 100,
        currency: "INR",
        accept_partial: false,
        reference_id: `LN-${created.id.slice(0, 8)}`,
        description: `LokNiti project pledge: ${project.title}`,
        notes: { project_id: projectId, pledge_id: created.id },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status < 300) {
      const result = (await response.json()) as { id?: string; short_url?: string };
      return applyPaymentLinkResult(created.id, {
        paymentLinkId: result.id ?? null,
        paymentLinkUrl: result.short_url ?? null,
        status: "payment_link_issued",
      });
    }
    return updatePledgeStatus(created.id, "payment_link_failed");
  } catch {
    return updatePledgeStatus(created.id, "payment_link_failed");
  }
}

export async function listPledges(projectId: string): Promise<PledgeRecord[]> {
  return listPledgesFromRepo(projectId);
}

export async function submitPaymentProof(
  pledgeId: string,
  input: PaymentProofInput,
): Promise<PledgeRecord> {
  return db.$transaction(async (tx) => {
    const pledge = await tx.fundingPledge.findUnique({ where: { id: pledgeId } });
    if (!pledge) throw new NotFoundError("Pledge not found");
    if (input.paid_amount > pledge.amount) {
      throw new HttpError(422, "Paid amount cannot exceed pledge");
    }
    const updated = await submitPaymentProofTx(tx, pledgeId, {
      reference: input.reference,
      paidAmount: input.paid_amount,
    });
    await recordAuditEvent(tx, {
      entityType: "funding_pledge",
      entityId: pledgeId,
      eventType: "payment_proof_submitted",
      actorId: null,
      payload: { amount: input.paid_amount, reference: input.reference },
    });
    return updated;
  });
}

export async function decidePaymentProof(pledgeId: string, approve: boolean): Promise<PledgeRecord> {
  return db.$transaction(async (tx) => {
    const existing = await tx.fundingPledge.findUnique({ where: { id: pledgeId } });
    if (!existing) throw new NotFoundError("Pledge not found");
    const updated = await decidePaymentProofTx(tx, pledgeId, approve);
    await recordAuditEvent(tx, {
      entityType: "funding_pledge",
      entityId: pledgeId,
      eventType: approve ? "payment_proof_approved" : "payment_proof_rejected",
      actorId: null,
    });
    return updated;
  });
}

const SIGNATURE_HEX = /^[0-9a-f]+$/i;

export async function processRazorpayWebhook(
  rawBody: Buffer,
  signature: string | null,
): Promise<{ received: boolean; event: string }> {
  if (!config.razorpayWebhookSecret) {
    throw new HttpError(503, "Razorpay webhook is not configured");
  }
  const expected = createHmac("sha256", config.razorpayWebhookSecret).update(rawBody).digest("hex");
  const valid =
    !!signature &&
    SIGNATURE_HEX.test(signature) &&
    signature.length === expected.length &&
    timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(signature, "hex"));
  if (!valid) {
    throw new HttpError(401, "Invalid Razorpay webhook signature");
  }

  const payload = JSON.parse(rawBody.toString("utf8")) as {
    event?: string;
    payload?: { payment_link?: { entity?: { id?: string; amount_paid?: number } } };
  };
  const event = payload.event ?? "";
  const entity = payload.payload?.payment_link?.entity ?? {};
  const linkId = entity.id;

  if (linkId && (event === "payment_link.paid" || event === "payment_link.partially_paid")) {
    const pledge = await findPledgeByPaymentLinkId(linkId);
    if (pledge) {
      const paidAmount = Math.floor((entity.amount_paid ?? 0) / 100);
      await applyWebhookPaymentUpdate(
        pledge.id,
        paidAmount,
        event === "payment_link.paid" ? "funded" : "partially_funded",
      );
    }
  }

  return { received: true, event };
}

export async function requestTranche(
  pledgeId: string,
  input: TrancheCreateInput,
): Promise<TrancheRecord> {
  const pledge = await findPledgeById(pledgeId);
  const milestone = await db.milestone.findUnique({ where: { id: input.milestone_id } });
  if (!pledge || !milestone || milestone.projectId !== pledge.project_id) {
    throw new NotFoundError("Pledge or milestone not found");
  }
  const committed = await committedTrancheTotal(pledgeId);
  if (committed + input.amount > pledge.amount) {
    throw new ConflictError("Tranches cannot exceed the pledged amount");
  }
  return createTranche({ pledgeId, milestoneId: input.milestone_id, amount: input.amount });
}

export async function decideTranche(
  pledgeId: string,
  trancheId: string,
  input: TrancheDecisionInput,
  actor: { id: string },
): Promise<TrancheRecord> {
  return db.$transaction(async (tx) => {
    const tranche = await tx.trancheRelease.findUnique({ where: { id: trancheId } });
    if (!tranche || tranche.pledgeId !== pledgeId) throw new NotFoundError("Tranche not found");
    const milestone = await tx.milestone.findUniqueOrThrow({ where: { id: tranche.milestoneId } });
    if (input.approve && !milestone.verified) {
      throw new ConflictError("Milestone must be verified before tranche approval");
    }
    const updated = await updateTrancheDecision(tx, trancheId, {
      status: input.approve ? "released" : "rejected",
      proofReference: input.proof_reference ?? null,
      approvedById: actor.id,
    });
    await recordAuditEvent(tx, {
      entityType: "tranche_release",
      entityId: trancheId,
      eventType: updated.status,
      actorId: actor.id,
      payload: { pledge_id: pledgeId, amount: updated.amount },
    });
    return updated;
  });
}

export async function listTranches(pledgeId: string): Promise<TrancheRecord[]> {
  return listTranchesFromRepo(pledgeId);
}
