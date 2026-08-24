import db, { Prisma } from "@repo/database";

// Ported from backend/app/services/audit.py. record() takes the same
// transaction client the caller is already using (mirroring the source's
// `audit.record(session, ...)` pattern) so the audit row commits atomically
// with the business change it's logging.
export interface AuditEventRecord {
  id: string;
  entity_type: string;
  entity_id: string;
  event_type: string;
  actor_id: string | null;
  payload: Record<string, unknown>;
  created_at: Date;
}

export interface RecordAuditEventParams {
  entityType: string;
  entityId: string;
  eventType: string;
  actorId?: string | null;
  payload?: Record<string, unknown>;
}

export async function recordAuditEvent(
  tx: Prisma.TransactionClient,
  params: RecordAuditEventParams,
): Promise<void> {
  await tx.auditEvent.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      eventType: params.eventType,
      actorId: params.actorId ?? null,
      payload: (params.payload ?? {}) as Prisma.InputJsonValue,
    },
  });
}

export async function listAuditEvents(filters: {
  entityType?: string;
  entityId?: string;
}): Promise<AuditEventRecord[]> {
  const rows = await db.auditEvent.findMany({
    where: {
      ...(filters.entityType ? { entityType: filters.entityType } : {}),
      ...(filters.entityId ? { entityId: filters.entityId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return rows.map((row) => ({
    id: row.id,
    entity_type: row.entityType,
    entity_id: row.entityId,
    event_type: row.eventType,
    actor_id: row.actorId,
    payload: (row.payload as Record<string, unknown> | null) ?? {},
    created_at: row.createdAt,
  }));
}
