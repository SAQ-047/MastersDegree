import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";

export type AppDb = NodePgDatabase<typeof schema> | PgliteDatabase<typeof schema>;

interface DbState {
  db: AppDb;
  driver: "pg" | "pglite";
  pool?: Pool;
  pglite?: PGlite;
}

const globalForDb = globalThis as unknown as {
  __qazStyleDbState?: DbState;
};

function getDatabaseUrl(): string {
  return process.env.DATABASE_URL || "pglite://./data/qazstyle-pg";
}

export function getDbState(): DbState {
  if (globalForDb.__qazStyleDbState) {
    return globalForDb.__qazStyleDbState;
  }

  const url = getDatabaseUrl();

  if (url.startsWith("pglite://")) {
    const rawPath = url.replace("pglite://", "");
    const resolvedDir = path.resolve(process.cwd(), rawPath);
    fs.mkdirSync(resolvedDir, { recursive: true });
    const client = new PGlite(resolvedDir);
    const db = drizzlePglite(client, { schema });
    globalForDb.__qazStyleDbState = { db, driver: "pglite", pglite: client };
    return globalForDb.__qazStyleDbState;
  }

  const pool = new Pool({ connectionString: url });
  const db = drizzlePg(pool, { schema });
  globalForDb.__qazStyleDbState = { db, driver: "pg", pool };
  return globalForDb.__qazStyleDbState;
}

export function getDb(): AppDb {
  return getDbState().db;
}

export async function closeDb(): Promise<void> {
  const state = globalForDb.__qazStyleDbState;
  if (!state) return;
  if (state.pool) {
    await state.pool.end();
  }
  if (state.pglite) {
    await state.pglite.close();
  }
  globalForDb.__qazStyleDbState = undefined;
}
