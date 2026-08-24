import type { Request, Response } from "express";
import * as notificationsService from "../services/notifications.service";
import * as incubationService from "../services/incubation.service";
import { listAuditEvents } from "../repositories/audit.repository";
import { auditQuerySchema, incubationCreateSchema } from "../schemas/governance.schema";

export async function myNotifications(req: Request, res: Response) {
  // req.user is guaranteed by the requireAuth middleware this route is mounted behind.
  const notifications = await notificationsService.listMyNotifications(req.user!.id);
  res.status(200).json(notifications);
}

export async function readNotification(req: Request, res: Response) {
  const notification = await notificationsService.markNotificationRead(
    req.params.notificationId as string,
    req.user!.id,
  );
  res.status(200).json(notification);
}

export async function prepareIncubation(req: Request, res: Response) {
  const payload = incubationCreateSchema.parse(req.body);
  const record = await incubationService.upsert(
    req.params.projectId as string,
    payload,
    req.user!,
  );
  res.status(200).json(record);
}

export async function incubationPipeline(_req: Request, res: Response) {
  const packages = await incubationService.listPackages();
  res.status(200).json(packages);
}

export async function auditTrail(req: Request, res: Response) {
  const { entity_type, entity_id } = auditQuerySchema.parse(req.query);
  const events = await listAuditEvents({ entityType: entity_type, entityId: entity_id });
  res.status(200).json(events);
}
