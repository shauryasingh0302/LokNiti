import type { Request, Response } from "express";
import * as schemesService from "../services/schemes.service";

export async function runSchemeMatch(req: Request, res: Response) {
  const matches = await schemesService.matchProject(req.params.projectId as string);
  res.status(200).json(matches);
}

export async function projectSchemeMatches(req: Request, res: Response) {
  const matches = await schemesService.listMatches(req.params.projectId as string);
  res.status(200).json(matches);
}
