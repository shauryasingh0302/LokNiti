import type { Request, Response } from "express";
import * as verificationService from "../services/verification.service";
import { fieldVerificationCreateSchema } from "../schemas/verification.schema";

export async function requestDeploymentOtp(req: Request, res: Response) {
  // req.user is guaranteed by the requireRoles middleware this route is mounted behind.
  const result = await verificationService.requestOtp(req.params.projectId as string, req.user!);
  res.status(200).json(result);
}

export async function verifyDeployment(req: Request, res: Response) {
  const payload = fieldVerificationCreateSchema.parse(req.body);
  const project = await verificationService.verifyDeployment(
    req.params.projectId as string,
    payload,
    req.user!,
  );
  res.status(200).json(project);
}
