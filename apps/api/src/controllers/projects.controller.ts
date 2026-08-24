import type { Request, Response } from "express";
import * as projectsService from "../services/projects.service";
import {
  milestoneVerificationSchema,
  projectCreateSchema,
  stageUpdateSchema,
} from "../schemas/project.schema";

export async function createProject(req: Request, res: Response) {
  const payload = projectCreateSchema.parse(req.body);
  // req.user is guaranteed by the requireRoles middleware this route is mounted behind.
  const project = await projectsService.createProject(payload, req.user!);
  res.status(201).json(project);
}

export async function browseProjects(_req: Request, res: Response) {
  const projects = await projectsService.listProjects();
  res.status(200).json(projects);
}

export async function projectDetail(req: Request, res: Response) {
  const project = await projectsService.getProject(req.params.projectId as string);
  res.status(200).json(project);
}

export async function changeProjectStage(req: Request, res: Response) {
  const payload = stageUpdateSchema.parse(req.body);
  const project = await projectsService.updateStage(req.params.projectId as string, payload.stage);
  res.status(200).json(project);
}

export async function verifyProjectMilestone(req: Request, res: Response) {
  const payload = milestoneVerificationSchema.parse(req.body);
  const project = await projectsService.verifyMilestone(
    req.params.projectId as string,
    req.params.milestoneId as string,
    payload.payment_reference ?? null,
  );
  res.status(200).json(project);
}
