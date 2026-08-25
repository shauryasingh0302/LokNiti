import { api } from "./client";
import type { FieldVerificationCreateInput, OtpRequestResult, Project } from "./types";

export function requestDeploymentOtp(projectId: string) {
  return api.post<OtpRequestResult>(`/api/projects/${projectId}/deployment/otp`);
}

export function verifyDeployment(projectId: string, input: FieldVerificationCreateInput) {
  return api.post<Project>(`/api/projects/${projectId}/deployment/verify`, input);
}
