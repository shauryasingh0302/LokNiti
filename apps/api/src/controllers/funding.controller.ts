import type { Request, Response } from "express";
import * as fundingService from "../services/funding.service";
import {
  paymentProofDecisionSchema,
  paymentProofSchema,
  pledgeCreateSchema,
  trancheCreateSchema,
  trancheDecisionSchema,
} from "../schemas/funding.schema";

export async function createPledge(req: Request, res: Response) {
  const payload = pledgeCreateSchema.parse(req.body);
  const pledge = await fundingService.createPledge(req.params.projectId as string, payload);
  res.status(201).json(pledge);
}

export async function projectPledges(req: Request, res: Response) {
  const pledges = await fundingService.listPledges(req.params.projectId as string);
  res.status(200).json(pledges);
}

export async function submitPaymentProof(req: Request, res: Response) {
  const payload = paymentProofSchema.parse(req.body);
  const pledge = await fundingService.submitPaymentProof(req.params.pledgeId as string, payload);
  res.status(200).json(pledge);
}

export async function decidePaymentProof(req: Request, res: Response) {
  const payload = paymentProofDecisionSchema.parse(req.body);
  const pledge = await fundingService.decidePaymentProof(
    req.params.pledgeId as string,
    payload.approve,
  );
  res.status(200).json(pledge);
}

export async function requestTranche(req: Request, res: Response) {
  const payload = trancheCreateSchema.parse(req.body);
  const tranche = await fundingService.requestTranche(req.params.pledgeId as string, payload);
  res.status(201).json(tranche);
}

export async function pledgeTranches(req: Request, res: Response) {
  const tranches = await fundingService.listTranches(req.params.pledgeId as string);
  res.status(200).json(tranches);
}

export async function decideTranche(req: Request, res: Response) {
  const payload = trancheDecisionSchema.parse(req.body);
  // req.user is guaranteed by the requireRoles middleware this route is mounted behind.
  const tranche = await fundingService.decideTranche(
    req.params.pledgeId as string,
    req.params.trancheId as string,
    payload,
    req.user!,
  );
  res.status(200).json(tranche);
}

export async function razorpayWebhook(req: Request, res: Response) {
  const signature = req.header("x-razorpay-signature") ?? null;
  const result = await fundingService.processRazorpayWebhook(req.body as Buffer, signature);
  res.status(200).json(result);
}
