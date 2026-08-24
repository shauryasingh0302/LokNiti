import express, { Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import logger from "./config/logger";
import TestRouter from "./routes/health.routes";
import ChallengesRouter from "./routes/challenges.routes";
import ProjectsRouter from "./routes/projects.routes";
import MarketplaceRouter from "./routes/marketplace.routes";
import FundingRouter, { razorpayWebhookRouter } from "./routes/funding.routes";
import GovernanceRouter from "./routes/governance.routes";
import DashboardRouter from "./routes/dashboard.routes";
import { mediaFileRouter } from "./routes/media.routes";
import { auth } from "./lib/auth";
import { toNodeHandler } from "better-auth/node";
import { errorHandler } from "./middleware/errorHandler";

const app: Express = express();

app.use(
  cors({
    origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    credentials: true,
    // PATCH is required by e.g. project stage/task-status updates.
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(pinoHttp({ logger }));

app.all("/api/auth/*splat", toNodeHandler(auth)); // Better Auth's handler must be mounted before the body parsers below — it reads the raw request body itself. Express 5's router (path-to-regexp v7+) requires a named wildcard instead of the bare Express 4 "*".

// Mounted before express.json() — see funding.routes.ts for why the Razorpay
// webhook needs the untouched raw body.
app.use("/api/funding", razorpayWebhookRouter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", TestRouter);
app.use("/api/challenges", ChallengesRouter);
app.use("/api/projects", ProjectsRouter);
app.use("/api/marketplace", MarketplaceRouter);
app.use("/api/funding", FundingRouter);
app.use("/api/governance", GovernanceRouter);
app.use("/api/dashboard", DashboardRouter);
app.use("/api/media", mediaFileRouter);

app.use(errorHandler);

export { app };