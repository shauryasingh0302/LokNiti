import type { Request, Response } from "express";
import * as challengesService from "../services/challenges.service";
import { browseChallengesQuerySchema, challengeCreateSchema } from "../schemas/challenge.schema";

// Submit a citizen, PRI, or ULB challenge for analysis and routing.
export async function submitChallenge(req: Request, res: Response) {
  const payload = challengeCreateSchema.parse(req.body);
  const challenge = await challengesService.createChallenge(payload);
  res.status(201).json(challenge);
}

export async function browseChallenges(req: Request, res: Response) {
  const query = browseChallengesQuerySchema.parse(req.query);
  const challenges = await challengesService.listChallenges(query);
  res.status(200).json(challenges);
}

export async function challengeDetail(req: Request, res: Response) {
  const challenge = await challengesService.getChallenge(req.params.challengeId as string);
  res.status(200).json(challenge);
}
