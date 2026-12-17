import path from "path";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { getDbState, closeDb } from "./index";
import { loadEnvFile } from "./load-env";

async function main() {
  loadEnvFile();
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  const state = getDbState();
  console.log(`Running PostgreSQL migrations (${state.driver}) from ${migrationsFolder}...`);

  if (state.driver === "pglite") {
    await migratePglite(state.db as Parameters<typeof migratePglite>[0], { migrationsFolder });
  } else {
    await migratePg(state.db as Parameters<typeof migratePg>[0], { migrationsFolder });
  }

  console.log("Migrations applied successfully.");
  await closeDb();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
