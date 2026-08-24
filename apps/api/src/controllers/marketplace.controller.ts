import type { Request, Response } from "express";
import * as marketplaceService from "../services/marketplace.service";
import {
  offerCreateSchema,
  offersQuerySchema,
  partnerCreateSchema,
  partnersQuerySchema,
} from "../schemas/marketplace.schema";

export async function partners(req: Request, res: Response) {
  const { sector } = partnersQuerySchema.parse(req.query);
  const result = await marketplaceService.listPartners(sector);
  res.status(200).json(result);
}

export async function registerPartner(req: Request, res: Response) {
  const payload = partnerCreateSchema.parse(req.body);
  // req.user is guaranteed by the requireRoles middleware this route is mounted behind.
  const partner = await marketplaceService.registerPartner(payload, req.user!);
  res.status(201).json(partner);
}

export async function offers(req: Request, res: Response) {
  const { project_id } = offersQuerySchema.parse(req.query);
  const result = await marketplaceService.listOffers(project_id);
  res.status(200).json(result);
}

export async function createOffer(req: Request, res: Response) {
  const payload = offerCreateSchema.parse(req.body);
  const offer = await marketplaceService.createOffer(
    req.params.partnerId as string,
    payload,
    req.user!,
  );
  res.status(201).json(offer);
}
