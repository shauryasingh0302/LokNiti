import type { Request, Response } from "express";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { verifyMediaToken } from "../lib/mediaSigning";
import { getRequestUser } from "../middleware/auth";
import * as mediaService from "../services/media.service";

// Reviewer roles see the provider's untouched response alongside the
// normalized analysis; citizens get the summary only.
const RAW_ANALYSIS_ROLES = new Set(["faculty", "panchayat", "government", "admin"]);

async function canSeeRawAnalysis(req: Request): Promise<boolean> {
  const user = req.user ?? (await getRequestUser(req));
  return user !== null && RAW_ANALYSIS_ROLES.has(user.role);
}

export async function addChallengeMedia(req: Request, res: Response) {
  const file = req.file;
  if (!file) throw new BadRequestError("The uploaded file is empty");
  const media = await mediaService.uploadMedia(req.params.challengeId as string, {
    buffer: file.buffer,
    mimetype: file.mimetype,
    originalname: file.originalname,
  });
  res.status(201).json(media);
}

export async function challengeMedia(req: Request, res: Response) {
  const media = await mediaService.listMedia(req.params.challengeId as string, {
    includeRaw: await canSeeRawAnalysis(req),
  });
  res.status(200).json(media);
}

export async function analyzeChallengeMedia(req: Request, res: Response) {
  const analysis = await mediaService.requestAnalysis(
    req.params.challengeId as string,
    req.params.mediaId as string,
    { includeRaw: await canSeeRawAnalysis(req) },
  );
  res.status(200).json(analysis);
}

export async function accessChallengeMedia(req: Request, res: Response) {
  const access = await mediaService.createAccessUrl(
    req.params.challengeId as string,
    req.params.mediaId as string,
  );
  res.status(200).json(access);
}

export async function transcribeChallengeMedia(req: Request, res: Response) {
  const result = await mediaService.requestTranscription(
    req.params.challengeId as string,
    req.params.mediaId as string,
  );
  res.status(200).json(result);
}

export async function downloadMediaFile(req: Request, res: Response) {
  const mediaId = req.params.mediaId as string;
  const expires = Number(req.query.expires);
  const token = String(req.query.token ?? "");
  if (!verifyMediaToken(mediaId, expires, token)) {
    throw new NotFoundError("Media asset not found");
  }
  const file = await mediaService.getMediaFileForDownload(mediaId);
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${file.filename}"`);
  res.send(file.buffer);
}
