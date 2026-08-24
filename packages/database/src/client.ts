/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */

import "dotenv/config";
import { PrismaClient } from "./generated/prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
  var __pglite: any;
}

const isTest = process.env.NODE_ENV === "test";
const isDevelopment = process.env.NODE_ENV === "development";

let adapter;
let pgliteInstance;

if (isTest || isDevelopment) {
  const { PGlite } = require("@electric-sql/pglite");
  const { PrismaPGlite } = require("pglite-prisma-adapter");
  if (!globalThis.__pglite) {
    const dataDir = isTest ? "memory://" : "./pglite-dev-db";
    globalThis.__pglite = new PGlite(dataDir);
  }
  pgliteInstance = globalThis.__pglite;
  adapter = new PrismaPGlite(pgliteInstance);
} else {
  const { PrismaPg } = require("@prisma/adapter-pg");
  const { Pool } = require("pg");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  adapter = new PrismaPg(pool);
}

const db =
  globalThis.prisma ||
  new PrismaClient({
    adapter,
    log: isDevelopment ? ["query", "info", "warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV === "development" || isTest) {
  globalThis.prisma = db;
}

export { pgliteInstance };
export default db;
