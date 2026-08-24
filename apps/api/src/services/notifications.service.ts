import {
  listForUser,
  markRead,
  type NotificationRecord,
} from "../repositories/notifications.repository";

// Ported from backend/app/services/notifications.py's read side.
export async function listMyNotifications(userId: string): Promise<NotificationRecord[]> {
  return listForUser(userId);
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<NotificationRecord> {
  return markRead(notificationId, userId);
}
