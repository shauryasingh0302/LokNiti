import { randomUUID } from "node:crypto";
import db, { Prisma } from "@repo/database";

// Ported from backend/app/services/workspaces.py's response-shaping helpers
// (_task, _credit, _message, _search) — snake_case wire format preserved.

export interface TaskRecord {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  assignee: string | null;
  due_date: string | null;
  status: string;
  created_at: Date;
}

export interface CreditMappingRecord {
  id: string;
  project_id: string;
  student_name: string;
  student_identifier: string | null;
  credits: number;
  learning_hours: number;
  nep_level: string;
  abc_status: string;
  abc_reference: string | null;
  created_at: Date;
}

export interface MessageRecord {
  id: string;
  project_id: string;
  sender_id: string | null;
  sender_name: string;
  sender_role: string | null;
  body: string;
  created_at: Date;
}

export interface PriorArtResult {
  title: string;
  authors: string[];
  year: number | null;
  source: string;
  url: string;
  identifier: string | null;
}

export interface PriorArtSearchRecord {
  id: string;
  project_id: string;
  query: string;
  results: PriorArtResult[];
  provider_status: string;
  patent_search_url: string;
  created_at: Date;
}

export interface WorkspaceRecord {
  tasks: TaskRecord[];
  credits: CreditMappingRecord[];
  messages: MessageRecord[];
  prior_art_searches: PriorArtSearchRecord[];
}

type TaskRow = Awaited<ReturnType<typeof db.projectTask.findFirstOrThrow>>;
type CreditRow = Awaited<ReturnType<typeof db.academicCreditRecord.findFirstOrThrow>>;
type SearchRow = Awaited<ReturnType<typeof db.priorArtSearch.findFirstOrThrow>>;

function toDateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function patentSearchUrl(query: string): string {
  return `https://patents.google.com/?q=${encodeURIComponent(query).replace(/%20/g, "+")}`;
}

function toTaskRecord(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    project_id: row.projectId,
    title: row.title,
    description: row.description,
    assignee: row.assignee,
    due_date: toDateOnly(row.dueDate),
    status: row.status,
    created_at: row.createdAt,
  };
}

function toCreditRecord(row: CreditRow): CreditMappingRecord {
  return {
    id: row.id,
    project_id: row.projectId,
    student_name: row.studentName,
    student_identifier: row.studentIdentifier,
    credits: row.credits,
    learning_hours: row.learningHours,
    nep_level: row.nepLevel,
    abc_status: row.abcStatus,
    abc_reference: row.abcReference,
    created_at: row.createdAt,
  };
}

function toSearchRecord(row: SearchRow): PriorArtSearchRecord {
  return {
    id: row.id,
    project_id: row.projectId,
    query: row.query,
    results: ((row.results as unknown as PriorArtResult[] | null) ?? []),
    provider_status: row.providerStatus,
    patent_search_url: patentSearchUrl(row.query),
    created_at: row.createdAt,
  };
}

export async function projectExists(projectId: string): Promise<boolean> {
  const row = await db.project.findUnique({ where: { id: projectId }, select: { id: true } });
  return row !== null;
}

export async function getWorkspaceData(projectId: string): Promise<WorkspaceRecord> {
  const [tasks, credits, messages, searches] = await Promise.all([
    db.projectTask.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } }),
    db.academicCreditRecord.findMany({ where: { projectId }, orderBy: { studentName: "asc" } }),
    db.projectMessage.findMany({
      where: { projectId },
      orderBy: { createdAt: "asc" },
      include: { sender: { select: { name: true, role: true } } },
    }),
    db.priorArtSearch.findMany({ where: { projectId }, orderBy: { createdAt: "desc" } }),
  ]);
  return {
    tasks: tasks.map(toTaskRecord),
    credits: credits.map(toCreditRecord),
    messages: messages.map((row) => ({
      id: row.id,
      project_id: row.projectId,
      sender_id: row.senderId,
      sender_name: row.sender?.name || "LokNiti member",
      sender_role: row.sender?.role || null,
      body: row.body,
      created_at: row.createdAt,
    })),
    prior_art_searches: searches.map(toSearchRecord),
  };
}

export interface CreateTaskParams {
  projectId: string;
  title: string;
  description: string | null;
  assignee: string | null;
  dueDate: string | null;
}

export async function createTask(params: CreateTaskParams): Promise<TaskRecord> {
  const row = await db.projectTask.create({
    data: {
      projectId: params.projectId,
      title: params.title,
      description: params.description,
      assignee: params.assignee,
      dueDate: params.dueDate ? new Date(params.dueDate) : null,
      status: "todo",
    },
  });
  return toTaskRecord(row);
}

export async function findTask(projectId: string, taskId: string): Promise<TaskRow | null> {
  const row = await db.projectTask.findUnique({ where: { id: taskId } });
  return row && row.projectId === projectId ? row : null;
}

export async function updateTaskStatus(taskId: string, status: string): Promise<TaskRecord> {
  const row = await db.projectTask.update({ where: { id: taskId }, data: { status } });
  return toTaskRecord(row);
}

export interface CreateCreditMappingParams {
  projectId: string;
  studentName: string;
  studentIdentifier: string | null;
  credits: number;
  learningHours: number;
  nepLevel: string;
}

export async function createCreditMapping(
  params: CreateCreditMappingParams,
): Promise<CreditMappingRecord> {
  const abcReference = `LN-ABC-${randomUUID().slice(0, 8).toUpperCase()}`;
  const row = await db.academicCreditRecord.create({
    data: {
      projectId: params.projectId,
      studentName: params.studentName,
      studentIdentifier: params.studentIdentifier,
      credits: params.credits,
      learningHours: params.learningHours,
      nepLevel: params.nepLevel,
      abcStatus: "mapped",
      abcReference,
    },
  });
  return toCreditRecord(row);
}

export interface CreateMessageParams {
  projectId: string;
  senderId: string | null;
  senderName: string;
  body: string;
}

export async function createMessage(params: CreateMessageParams & { senderRole?: string | null }): Promise<MessageRecord> {
  const row = await db.projectMessage.create({
    data: { projectId: params.projectId, senderId: params.senderId, body: params.body },
    include: { sender: { select: { role: true } } },
  });
  return {
    id: row.id,
    project_id: row.projectId,
    sender_id: row.senderId,
    sender_name: params.senderName,
    sender_role: row.sender?.role || params.senderRole || null,
    body: row.body,
    created_at: row.createdAt,
  };
}

export interface CreatePriorArtSearchParams {
  projectId: string;
  query: string;
  results: PriorArtResult[];
  providerStatus: string;
}

export async function createPriorArtSearch(
  params: CreatePriorArtSearchParams,
): Promise<PriorArtSearchRecord> {
  const row = await db.priorArtSearch.create({
    data: {
      projectId: params.projectId,
      query: params.query,
      results: params.results as unknown as Prisma.InputJsonValue,
      providerStatus: params.providerStatus,
    },
  });
  return toSearchRecord(row);
}
