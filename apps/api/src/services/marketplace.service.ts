import db, { Prisma } from "@repo/database";
import { ConflictError, ForbiddenError, NotFoundError } from "../lib/errors";
import { recordAuditEvent } from "../repositories/audit.repository";
import {
  listOffers as listOffersFromRepo,
  listPartners as listPartnersFromRepo,
  type OfferRecord,
  type PartnerRecord,
} from "../repositories/marketplace.repository";
import type { OfferCreateInput, PartnerCreateInput } from "../schemas/marketplace.schema";

// Ported from backend/app/services/marketplace.py.

export async function listPartners(sector?: string): Promise<PartnerRecord[]> {
  return listPartnersFromRepo(sector);
}

export async function registerPartner(
  input: PartnerCreateInput,
  actor: { id: string; role: string },
): Promise<PartnerRecord> {
  return db.$transaction(async (tx) => {
    const existing = await tx.industryPartner.findFirst({
      where: { name: { equals: input.name, mode: "insensitive" } },
    });
    if (existing) throw new ConflictError("Industry partner already exists");

    const row = await tx.industryPartner.create({
      data: {
        ownerId: actor.id,
        name: input.name,
        sector: input.sector,
        capabilities: input.capabilities as Prisma.InputJsonValue,
        contributionTypes: input.contribution_types as Prisma.InputJsonValue,
        districts: input.districts as Prisma.InputJsonValue,
        website: input.website ?? null,
        verified: actor.role === "admin",
      },
    });

    await recordAuditEvent(tx, {
      entityType: "industry_partner",
      entityId: row.id,
      eventType: "registered",
      actorId: actor.id,
      payload: { sector: row.sector },
    });

    return {
      id: row.id,
      name: row.name,
      sector: row.sector,
      capabilities: (row.capabilities as string[] | null) ?? [],
      contribution_types: (row.contributionTypes as string[] | null) ?? [],
      districts: (row.districts as string[] | null) ?? [],
      website: row.website,
      verified: row.verified,
      created_at: row.createdAt,
    };
  });
}

export async function createOffer(
  partnerId: string,
  input: OfferCreateInput,
  actor: { id: string; role: string },
): Promise<OfferRecord> {
  return db.$transaction(async (tx) => {
    const partner = await tx.industryPartner.findUnique({ where: { id: partnerId } });
    if (!partner) throw new NotFoundError("Industry partner not found");
    if (actor.role !== "admin" && partner.ownerId !== actor.id) {
      throw new ForbiddenError("Only the partner owner can create offers");
    }
    const project = await tx.project.findUnique({ where: { id: input.project_id } });
    if (!project) throw new NotFoundError("Project not found");

    const offer = await tx.industryOffer.create({
      data: {
        partnerId,
        projectId: input.project_id,
        offerType: input.offer_type,
        title: input.title,
        details: input.details,
        amount: input.amount,
        mentorshipHours: input.mentorship_hours,
        status: "offered",
      },
    });

    await recordAuditEvent(tx, {
      entityType: "industry_offer",
      entityId: offer.id,
      eventType: "created",
      actorId: actor.id,
      payload: { project_id: input.project_id, offer_type: input.offer_type },
    });

    return {
      id: offer.id,
      partner_id: partnerId,
      partner_name: partner.name,
      project_id: offer.projectId,
      offer_type: offer.offerType,
      title: offer.title,
      details: offer.details,
      amount: offer.amount,
      mentorship_hours: offer.mentorshipHours,
      status: offer.status,
      created_at: offer.createdAt,
    };
  });
}

export async function listOffers(projectId?: string): Promise<OfferRecord[]> {
  return listOffersFromRepo(projectId);
}
