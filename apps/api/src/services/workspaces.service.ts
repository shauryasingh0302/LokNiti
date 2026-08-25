import { HttpError, NotFoundError } from "../lib/errors";
import {
  createCreditMapping,
  createMessage,
  createPriorArtSearch,
  createTask,
  findTask,
  getWorkspaceData,
  projectExists,
  updateTaskStatus,
  type CreditMappingRecord,
  type MessageRecord,
  type PriorArtResult,
  type PriorArtSearchRecord,
  type TaskRecord,
  type WorkspaceRecord,
} from "../repositories/workspaces.repository";
import { getProject } from "./projects.service";
import type {
  CreditMappingCreateInput,
  MessageCreateInput,
  TaskCreateInput,
  TaskStatus,
} from "../schemas/project.schema";

// Ported from backend/app/services/workspaces.py.

async function requireProject(projectId: string): Promise<void> {
  if (!(await projectExists(projectId))) throw new NotFoundError("Project not found");
}

export async function getWorkspace(projectId: string) {
  const project = await getProject(projectId);
  const data: WorkspaceRecord = await getWorkspaceData(projectId);
  return { project, ...data };
}

export async function createProjectTask(
  projectId: string,
  input: TaskCreateInput,
): Promise<TaskRecord> {
  await requireProject(projectId);
  return createTask({
    projectId,
    title: input.title,
    description: input.description ?? null,
    assignee: input.assignee ?? null,
    dueDate: input.due_date ?? null,
  });
}

export async function updateProjectTask(
  projectId: string,
  taskId: string,
  status: TaskStatus,
): Promise<TaskRecord> {
  const task = await findTask(projectId, taskId);
  if (!task) throw new NotFoundError("Task not found");
  return updateTaskStatus(taskId, status);
}

export async function mapCredits(
  projectId: string,
  input: CreditMappingCreateInput,
): Promise<CreditMappingRecord> {
  await requireProject(projectId);
  return createCreditMapping({
    projectId,
    studentName: input.student_name,
    studentIdentifier: input.student_identifier ?? null,
    credits: input.credits,
    learningHours: input.learning_hours,
    nepLevel: input.nep_level,
  });
}

export async function postMessage(
  projectId: string,
  input: MessageCreateInput,
  actor: { id: string; name: string; role?: string | null },
): Promise<MessageRecord> {
  await requireProject(projectId);
  return createMessage({
    projectId,
    senderId: actor.id,
    senderName: actor.name,
    senderRole: actor.role,
    body: input.body,
  });
}

interface CrossrefAuthor {
  given?: string;
  family?: string;
}

interface CrossrefItem {
  DOI?: string;
  title?: string[];
  author?: CrossrefAuthor[];
  published?: { "date-parts"?: (number | null)[][] };
  URL?: string;
}

export async function searchPriorArt(
  projectId: string,
  query: string,
): Promise<PriorArtSearchRecord> {
  const trimmed = query.trim();
  if (trimmed.length < 3) {
    throw new HttpError(422, "Search query must contain at least 3 characters");
  }
  await requireProject(projectId);

  let results: PriorArtResult[] = [];
  let providerStatus = "crossref_available";
  try {
    const params = new URLSearchParams({
      "query.bibliographic": trimmed,
      rows: "6",
      select: "DOI,title,author,published,URL,type",
    });
    const response = await fetch(`https://api.crossref.org/works?${params.toString()}`, {
      headers: { "User-Agent": "LokNiti/1.0 (prior-art research)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Crossref returned ${response.status}`);
    const body = (await response.json()) as { message?: { items?: CrossrefItem[] } };
    const items = body.message?.items ?? [];
    results = items.map((item) => {
      const dateParts = item.published?.["date-parts"]?.[0];
      const authors = (item.author ?? [])
        .slice(0, 5)
        .map((author) => [author.given, author.family].filter(Boolean).join(" "))
        .filter(Boolean);
      return {
        title: item.title?.[0] ?? "Untitled work",
        authors,
        year: dateParts?.[0] ?? null,
        source: "Crossref scholarly metadata",
        url: item.URL ?? "",
        identifier: item.DOI ?? null,
      };
    });
  } catch {
    providerStatus = "crossref_unavailable";
    results = [];
  }

  return createPriorArtSearch({ projectId, query: trimmed, results, providerStatus });
}
