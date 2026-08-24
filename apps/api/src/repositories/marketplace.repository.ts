import db from "@repo/database";

// Ported from backend/app/services/marketplace.py's response-shaping helpers.
export interface PartnerRecord {
  id: string;
  name: string;
  sector: string;
  capabilities: string[];
  contribution_types: string[];
  districts: string[];
  website: string | null;
  verified: boolean;
  created_at: Date;
}

export interface OfferRecord {
  id: string;
  partner_id: string;
  partner_name: string;
  project_id: string;
  offer_type: string;
  title: string;
  details: string;
  amount: number;
  mentorship_hours: number;
  status: string;
  created_at: Date;
}

type PartnerRow = Awaited<ReturnType<typeof db.industryPartner.findFirstOrThrow>>;
type OfferRowWithPartner = Awaited<ReturnType<typeof db.industryOffer.findFirstOrThrow>> & {
  partner: { name: string };
};

function toPartnerRecord(row: PartnerRow): PartnerRecord {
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
}

function toOfferRecord(row: OfferRowWithPartner): OfferRecord {
  return {
    id: row.id,
    partner_id: row.partnerId,
    partner_name: row.partner.name,
    project_id: row.projectId,
    offer_type: row.offerType,
    title: row.title,
    details: row.details,
    amount: row.amount,
    mentorship_hours: row.mentorshipHours,
    status: row.status,
    created_at: row.createdAt,
  };
}

export async function listPartners(sector?: string): Promise<PartnerRecord[]> {
  const rows = await db.industryPartner.findMany({
    where: sector ? { sector: { contains: sector, mode: "insensitive" } } : undefined,
    orderBy: [{ verified: "desc" }, { name: "asc" }],
  });
  return rows.map(toPartnerRecord);
}

export async function listOffers(projectId?: string): Promise<OfferRecord[]> {
  const rows = await db.industryOffer.findMany({
    where: projectId ? { projectId } : undefined,
    orderBy: { createdAt: "desc" },
    include: { partner: { select: { name: true } } },
  });
  return rows.map(toOfferRecord);
}
