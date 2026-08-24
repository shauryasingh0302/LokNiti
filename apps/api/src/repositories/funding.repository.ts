import db, { Prisma } from "@repo/database";

// Ported from backend/app/services/funding.py's response-shaping helpers.
export interface PledgeRecord {
  id: string;
  project_id: string;
  partner_id: string | null;
  pledger_name: string;
  pledger_email: string | null;
  amount: number;
  paid_amount: number;
  status: string;
  payment_link_url: string | null;
  proof_reference: string | null;
  created_at: Date;
}

export interface TrancheRecord {
  id: string;
  pledge_id: string;
  milestone_id: string;
  amount: number;
  status: string;
  proof_reference: string | null;
  created_at: Date;
}

type PledgeRow = Awaited<ReturnType<typeof db.fundingPledge.findFirstOrThrow>>;
type TrancheRow = Awaited<ReturnType<typeof db.trancheRelease.findFirstOrThrow>>;

function toPledgeRecord(row: PledgeRow): PledgeRecord {
  return {
    id: row.id,
    project_id: row.projectId,
    partner_id: row.partnerId,
    pledger_name: row.pledgerName,
    pledger_email: row.pledgerEmail,
    amount: row.amount,
    paid_amount: row.paidAmount,
    status: row.status,
    payment_link_url: row.paymentLinkUrl,
    proof_reference: row.proofReference,
    created_at: row.createdAt,
  };
}

function toTrancheRecord(row: TrancheRow): TrancheRecord {
  return {
    id: row.id,
    pledge_id: row.pledgeId,
    milestone_id: row.milestoneId,
    amount: row.amount,
    status: row.status,
    proof_reference: row.proofReference,
    created_at: row.createdAt,
  };
}

export async function findPledgeById(id: string): Promise<PledgeRecord | null> {
  const row = await db.fundingPledge.findUnique({ where: { id } });
  return row ? toPledgeRecord(row) : null;
}

export async function listPledges(projectId: string): Promise<PledgeRecord[]> {
  const rows = await db.fundingPledge.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toPledgeRecord);
}

export async function updatePledgeStatus(id: string, status: string): Promise<PledgeRecord> {
  const row = await db.fundingPledge.update({ where: { id }, data: { status } });
  return toPledgeRecord(row);
}

export interface PaymentLinkResult {
  paymentLinkId: string | null;
  paymentLinkUrl: string | null;
  status: string;
}

export async function applyPaymentLinkResult(
  id: string,
  result: PaymentLinkResult,
): Promise<PledgeRecord> {
  const row = await db.fundingPledge.update({
    where: { id },
    data: {
      paymentLinkId: result.paymentLinkId,
      paymentLinkUrl: result.paymentLinkUrl,
      status: result.status,
    },
  });
  return toPledgeRecord(row);
}

export async function submitPaymentProofTx(
  tx: Prisma.TransactionClient,
  pledgeId: string,
  params: { reference: string; paidAmount: number },
): Promise<PledgeRecord> {
  const row = await tx.fundingPledge.update({
    where: { id: pledgeId },
    data: { proofReference: params.reference, paidAmount: params.paidAmount, status: "proof_submitted" },
  });
  return toPledgeRecord(row);
}

export async function decidePaymentProofTx(
  tx: Prisma.TransactionClient,
  pledgeId: string,
  approve: boolean,
): Promise<PledgeRecord> {
  const row = await tx.fundingPledge.update({
    where: { id: pledgeId },
    data: { status: approve ? "funded" : "proof_rejected", ...(approve ? {} : { paidAmount: 0 }) },
  });
  return toPledgeRecord(row);
}

export async function findPledgeByPaymentLinkId(linkId: string): Promise<PledgeRecord | null> {
  const row = await db.fundingPledge.findUnique({ where: { paymentLinkId: linkId } });
  return row ? toPledgeRecord(row) : null;
}

export async function applyWebhookPaymentUpdate(
  id: string,
  paidAmount: number,
  status: string,
): Promise<void> {
  await db.fundingPledge.update({ where: { id }, data: { paidAmount, status } });
}

export async function findTranche(
  pledgeId: string,
  trancheId: string,
): Promise<TrancheRow | null> {
  const row = await db.trancheRelease.findUnique({ where: { id: trancheId } });
  return row && row.pledgeId === pledgeId ? row : null;
}

export async function committedTrancheTotal(pledgeId: string): Promise<number> {
  const result = await db.trancheRelease.aggregate({
    where: { pledgeId, status: { not: "rejected" } },
    _sum: { amount: true },
  });
  return result._sum.amount ?? 0;
}

export async function createTranche(params: {
  pledgeId: string;
  milestoneId: string;
  amount: number;
}): Promise<TrancheRecord> {
  const row = await db.trancheRelease.create({
    data: {
      pledgeId: params.pledgeId,
      milestoneId: params.milestoneId,
      amount: params.amount,
      status: "requested",
    },
  });
  return toTrancheRecord(row);
}

export async function updateTrancheDecision(
  tx: Prisma.TransactionClient,
  trancheId: string,
  params: { status: string; proofReference: string | null; approvedById: string },
): Promise<TrancheRecord> {
  const row = await tx.trancheRelease.update({
    where: { id: trancheId },
    data: {
      status: params.status,
      proofReference: params.proofReference,
      approvedById: params.approvedById,
    },
  });
  return toTrancheRecord(row);
}

export async function listTranches(pledgeId: string): Promise<TrancheRecord[]> {
  const rows = await db.trancheRelease.findMany({
    where: { pledgeId },
    orderBy: { createdAt: "asc" },
  });
  return rows.map(toTrancheRecord);
}
