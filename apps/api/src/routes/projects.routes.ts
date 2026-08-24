import { Router } from "express";
import {
  browseProjects,
  changeProjectStage,
  createProject,
  projectDetail,
  verifyProjectMilestone,
} from "../controllers/projects.controller";
import {
  addProjectMessage,
  addProjectTask,
  changeTaskStatus,
  createCreditMapping,
  projectWorkspace,
  runPriorArtSearch,
} from "../controllers/workspaces.controller";
import {
  requestDeploymentOtp,
  verifyDeployment,
} from "../controllers/verification.controller";
import { requireRoles } from "../middleware/auth";

// Ported from backend/app/api/routes/projects.py. Mounted at /api/projects.
const router = Router();

router.post("/", requireRoles("faculty", "admin"), createProject);
router.get("/", browseProjects);
router.patch(
  "/:projectId/stage",
  requireRoles("faculty", "student", "admin"),
  changeProjectStage,
);
router.post(
  "/:projectId/milestones/:milestoneId/verify",
  requireRoles("faculty", "industry", "admin"),
  verifyProjectMilestone,
);
router.get(
  "/:projectId/workspace",
  requireRoles("faculty", "student", "admin"),
  projectWorkspace,
);
router.post(
  "/:projectId/tasks",
  requireRoles("faculty", "student", "admin"),
  addProjectTask,
);
router.patch(
  "/:projectId/tasks/:taskId",
  requireRoles("faculty", "student", "admin"),
  changeTaskStatus,
);
router.post("/:projectId/credits", requireRoles("faculty", "admin"), createCreditMapping);
router.post(
  "/:projectId/messages",
  requireRoles("faculty", "student", "admin"),
  addProjectMessage,
);
router.get(
  "/:projectId/prior-art",
  requireRoles("faculty", "student", "admin"),
  runPriorArtSearch,
);
router.post(
  "/:projectId/deployment/otp",
  requireRoles("panchayat", "admin"),
  requestDeploymentOtp,
);
router.post(
  "/:projectId/deployment/verify",
  requireRoles("panchayat", "admin"),
  verifyDeployment,
);
router.get("/:projectId", projectDetail);

export default router;
