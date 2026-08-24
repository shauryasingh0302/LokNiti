import db, { Prisma } from "@repo/database";
import { NotFoundError } from "../lib/errors";

// Ported from backend/app/services/notifications.py.
export interface NotificationRecord {
  id: string;
  channel: string;
  event_type: string;
  title: string;
  body: string;
  read: boolean;
  delivery_status: string;
  created_at: Date;
}

type NotificationRow = Awaited<ReturnType<typeof db.notificationRecord.findFirstOrThrow>>;

function toNotificationRecord(row: NotificationRow): NotificationRecord {
  return {
    id: row.id,
    channel: row.channel,
    event_type: row.eventType,
    title: row.title,
    body: row.body,
    read: row.read,
    delivery_status: row.deliveryStatus,
    created_at: row.createdAt,
  };
}

export async function listForUser(userId: string): Promise<NotificationRecord[]> {
  const rows = await db.notificationRecord.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toNotificationRecord);
}

export async function markRead(
  notificationId: string,
  userId: string,
): Promise<NotificationRecord> {
  const existing = await db.notificationRecord.findUnique({ where: { id: notificationId } });
  if (!existing || existing.userId !== userId) {
    throw new NotFoundError("Notification not found");
  }
  const row = await db.notificationRecord.update({
    where: { id: notificationId },
    data: { read: true },
  });
  return toNotificationRecord(row);
}

export interface CreateNotificationParams {
  userId: string | null;
  eventType: string;
  title: string;
  body: string;
  channel?: string;
}

export async function createNotification(
  tx: Prisma.TransactionClient,
  params: CreateNotificationParams,
): Promise<void> {
  const channel = params.channel ?? "in_app";
  await tx.notificationRecord.create({
    data: {
      userId: params.userId,
      channel,
      eventType: params.eventType,
      title: params.title,
      body: params.body,
      read: false,
      deliveryStatus: channel === "in_app" ? "in_app" : "awaiting_provider",
    },
  });
}
