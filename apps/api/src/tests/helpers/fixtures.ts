import db from "@repo/database";
import { createTestUser } from "./auth";

export async function createProject(overrides: { facultyId?: string, challengeId?: string, stage?: string } = {}) {
  let facultyId = overrides.facultyId;
  if (!facultyId) {
    const { user } = await createTestUser("faculty");
    facultyId = user.id;
  }
  
  let challengeId = overrides.challengeId;
  if (!challengeId) {
    const challenge = await createChallenge();
    challengeId = challenge.id;
  }
  
  return db.project.create({
    data: {
      challengeId,
      title: "Test Project " + Math.random().toString(36).substring(7),
      institution: "Test University",
      facultyLead: "Dr. Smith",
      academicCredits: 3,
      stage: overrides.stage || "concept",
    }
  });
}

export async function createChallenge(overrides: { reporterId?: string, status?: string } = {}) {
  let reporterId = overrides.reporterId;
  if (!reporterId) {
    const { user } = await createTestUser("citizen");
    reporterId = user.id;
  }
  return db.challenge.create({
    data: {
      reference: "CH-" + Math.random().toString(36).substring(7),
      title: "Test Challenge " + Math.random().toString(36).substring(7),
      description: "Description of the test challenge",
      domain: "education",
      district: "Central",
      locality: "Downtown",
      status: overrides.status || "received",
      priorityScore: 50,
      confidence: 0.9,
      
    }
  });
}

export async function createFundingPledge(overrides: { projectId?: string } = {}) {
  let projectId = overrides.projectId;
  if (!projectId) {
    const project = await createProject();
    projectId = project.id;
  }
  
  return db.fundingPledge.create({
    data: {
      projectId,
      pledgerName: "Test Pledger",
      amount: 5000,
      status: "pledged"
    }
  });
}
