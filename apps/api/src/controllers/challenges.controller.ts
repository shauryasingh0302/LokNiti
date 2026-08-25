import type { Request, Response } from "express";
import * as challengesService from "../services/challenges.service";
import { browseChallengesQuerySchema, challengeCreateSchema } from "../schemas/challenge.schema";
import { getRequestUser } from "../middleware/auth";

// Submit a citizen, PRI, or ULB challenge for analysis and routing.
export async function submitChallenge(req: Request, res: Response) {
  const user = await getRequestUser(req);
  const payload = challengeCreateSchema.parse(req.body);
  
  // Auto-associate authenticated citizen details if missing from payload
  if (user) {
    if (!payload.reporter_name) {
      payload.reporter_name = user.name;
    }
    if (!payload.reporter_phone && user.phone) {
      payload.reporter_phone = user.phone;
    }
  }

  const challenge = await challengesService.createChallenge(payload, user ?? undefined);
  res.status(201).json(challenge);
}

export async function browseChallenges(req: Request, res: Response) {
  const user = await getRequestUser(req);
  const query = browseChallengesQuerySchema.parse(req.query);
  const challenges = await challengesService.listChallenges(query, user ?? undefined);
  res.status(200).json(challenges);
}

export async function challengeDetail(req: Request, res: Response) {
  const user = await getRequestUser(req);
  const challenge = await challengesService.getChallenge(
    req.params.challengeId as string,
    user ?? undefined,
  );
  res.status(200).json(challenge);
}

// Withdraw a report. Restricted to the account that filed it (or an admin) —
// see deleteChallenge for why reporter_name/reporter_phone cannot be used.
export async function deleteChallenge(req: Request, res: Response) {
  // req.user is guaranteed by requireAuth
  const user = req.user!;
  await challengesService.deleteChallenge(req.params.challengeId as string, {
    id: user.id,
    role: user.role,
  });
  res.status(204).send();
}

export async function supportChallenge(req: Request, res: Response) {
  // req.user is guaranteed by requireAuth
  const challengeId = req.params.challengeId as string;
  const userId = req.user!.id;

  await challengesService.supportChallenge(challengeId, userId);
  res.status(200).json({ success: true });
}

export async function unsupportChallenge(req: Request, res: Response) {
  // req.user is guaranteed by requireAuth
  const challengeId = req.params.challengeId as string;
  const userId = req.user!.id;

  await challengesService.unsupportChallenge(challengeId, userId);
  res.status(200).json({ success: true });
}
