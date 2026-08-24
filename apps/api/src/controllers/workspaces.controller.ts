import type { Request, Response } from "express";
import * as workspacesService from "../services/workspaces.service";
import {
  creditMappingCreateSchema,
  messageCreateSchema,
  priorArtQuerySchema,
  taskCreateSchema,
  taskUpdateSchema,
} from "../schemas/project.schema";

export async function projectWorkspace(req: Request, res: Response) {
  const workspace = await workspacesService.getWorkspace(req.params.projectId as string);
  res.status(200).json(workspace);
}

export async function addProjectTask(req: Request, res: Response) {
  const payload = taskCreateSchema.parse(req.body);
  const task = await workspacesService.createProjectTask(req.params.projectId as string, payload);
  res.status(201).json(task);
}

export async function changeTaskStatus(req: Request, res: Response) {
  const payload = taskUpdateSchema.parse(req.body);
  const task = await workspacesService.updateProjectTask(
    req.params.projectId as string,
    req.params.taskId as string,
    payload.status,
  );
  res.status(200).json(task);
}

export async function createCreditMapping(req: Request, res: Response) {
  const payload = creditMappingCreateSchema.parse(req.body);
  const credit = await workspacesService.mapCredits(req.params.projectId as string, payload);
  res.status(201).json(credit);
}

export async function addProjectMessage(req: Request, res: Response) {
  const payload = messageCreateSchema.parse(req.body);
  // req.user is guaranteed by the requireRoles middleware this route is mounted behind.
  const message = await workspacesService.postMessage(
    req.params.projectId as string,
    payload,
    req.user!,
  );
  res.status(201).json(message);
}

export async function runPriorArtSearch(req: Request, res: Response) {
  const { query } = priorArtQuerySchema.parse(req.query);
  const search = await workspacesService.searchPriorArt(req.params.projectId as string, query);
  res.status(200).json(search);
}
