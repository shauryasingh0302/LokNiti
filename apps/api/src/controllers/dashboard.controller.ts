import type { Request, Response } from "express";
import * as dashboardService from "../services/dashboard.service";

export async function publicScorecard(_req: Request, res: Response) {
  const summary = await dashboardService.publicScorecard();
  res.status(200).json(summary);
}

export async function governmentDashboard(_req: Request, res: Response) {
  const dashboard = await dashboardService.governmentDashboard();
  res.status(200).json(dashboard);
}
