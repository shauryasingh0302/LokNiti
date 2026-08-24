import type { Request, Response } from "express";
import { challengeReviewSchema } from "../schemas/challenge.schema";
import * as reviewsService from "../services/reviews.service";

export async function manualReviewQueue(_req: Request, res: Response) {
  const queue = await reviewsService.listReviewQueue();
  res.status(200).json(queue);
}

export async function decideChallengeReview(req: Request, res: Response) {
  const payload = challengeReviewSchema.parse(req.body);
  // req.user is guaranteed by the requireRoles middleware this route is mounted behind.
  const reviewerId = req.user!.id;
  const challenge = await reviewsService.reviewChallenge(
    req.params.challengeId as string,
    payload,
    reviewerId,
  );
  res.status(200).json(challenge);
}
