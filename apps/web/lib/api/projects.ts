import { api } from "./client";
import type {
  CreditMapping,
  CreditMappingCreateInput,
  Project,
  ProjectCreateInput,
  ProjectMessage,
  ProjectStage,
  ProjectTask,
  PriorArtSearch,
  TaskCreateInput,
  TaskStatus,
  Workspace,
} from "./types";

export function listProjects() {
  return api.get<Project[]>("/api/projects");
}

export function getProject(projectId: string) {
  return api.get<Project>(`/api/projects/${projectId}`);
}

export function createProject(input: ProjectCreateInput) {
  return api.post<Project>("/api/projects", input);
}

export function changeProjectStage(projectId: string, stage: ProjectStage) {
  return api.patch<Project>(`/api/projects/${projectId}/stage`, { stage });
}

export function verifyProjectMilestone(
  projectId: string,
  milestoneId: string,
  paymentReference?: string | null,
) {
  return api.post<Project>(`/api/projects/${projectId}/milestones/${milestoneId}/verify`, {
    payment_reference: paymentReference ?? null,
  });
}

export function getProjectWorkspace(projectId: string) {
  return api.get<Workspace>(`/api/projects/${projectId}/workspace`);
}

export function createProjectTask(projectId: string, input: TaskCreateInput) {
  return api.post<ProjectTask>(`/api/projects/${projectId}/tasks`, input);
}

export function updateTaskStatus(projectId: string, taskId: string, status: TaskStatus) {
  return api.patch<ProjectTask>(`/api/projects/${projectId}/tasks/${taskId}`, { status });
}

export function createCreditMapping(projectId: string, input: CreditMappingCreateInput) {
  return api.post<CreditMapping>(`/api/projects/${projectId}/credits`, input);
}

export function postProjectMessage(projectId: string, body: string) {
  return api.post<ProjectMessage>(`/api/projects/${projectId}/messages`, { body });
}

export function searchPriorArt(projectId: string, query: string) {
  return api.get<PriorArtSearch>(
    `/api/projects/${projectId}/prior-art?query=${encodeURIComponent(query)}`,
  );
}
