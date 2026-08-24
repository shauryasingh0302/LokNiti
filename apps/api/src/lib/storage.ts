import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { config } from "../config";

// Local-disk media storage, replacing the source FastAPI backend's Supabase
// Storage integration (see backend/app/services/media.py) — this stack has
// no Supabase project configured elsewhere, so uploads live under
// apps/api/<uploadsDir> instead, keyed by the same "{challengeId}/{assetId}-
// {filename}" storage_path used by the source.
const root = resolve(process.cwd(), config.uploadsDir);

function resolvePath(storagePath: string): string {
  return join(root, storagePath);
}

export async function saveFile(storagePath: string, content: Buffer): Promise<void> {
  const fullPath = resolvePath(storagePath);
  await mkdir(dirname(fullPath), { recursive: true });
  await writeFile(fullPath, content);
}

export async function loadFile(storagePath: string): Promise<Buffer> {
  return readFile(resolvePath(storagePath));
}
