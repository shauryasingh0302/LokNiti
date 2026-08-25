import { api } from "./client";
import type { AuditEvent, IncubationCreateInput, IncubationPackage, NotificationItem } from "./types";

export function myNotifications() {
  return api.get<NotificationItem[]>("/api/governance/notifications");
}

export function readNotification(notificationId: string) {
  return api.post<NotificationItem>(`/api/governance/notifications/${notificationId}/read`);
}

export function prepareIncubation(projectId: string, input: IncubationCreateInput) {
  return api.put<IncubationPackage>(`/api/governance/projects/${projectId}/incubation`, input);
}

export function incubationPipeline() {
  return api.get<IncubationPackage[]>("/api/governance/incubation");
}

export function auditTrail(params?: { entity_type?: string; entity_id?: string }) {
  const query = new URLSearchParams();
  if (params?.entity_type) query.set("entity_type", params.entity_type);
  if (params?.entity_id) query.set("entity_id", params.entity_id);
  const qs = query.toString();
  return api.get<AuditEvent[]>(`/api/governance/audit${qs ? `?${qs}` : ""}`);
}
