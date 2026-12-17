import { eq } from "drizzle-orm";
import { getDb, closeDb } from "../src/db";
import { users, type UserRole } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth";
import { loadEnvFile } from "../src/db/load-env";

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return undefined;
  return process.argv[idx + 1];
}

async function main() {
  loadEnvFile();

  const email = getArg("--email")?.trim().toLowerCase();
  const password = getArg("--password");
  const name = getArg("--name")?.trim() || "QazStyle User";
  const role = (getArg("--role")?.trim() || "researcher") as UserRole;

  if (!email || !password || password.length < 8) {
    console.error(
      'Usage: npm run create-user -- --email user@example.kz --password "Min8Chars!" --role teacher|researcher|admin --name "Аты-жөні"'
    );
    process.exit(1);
  }

  if (!["teacher", "researcher", "admin"].includes(role)) {
    console.error("Role must be one of: teacher, researcher, admin");
    process.exit(1);
  }

  const db = getDb();
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const passwordHash = hashPassword(password);

  if (existing.length > 0) {
    await db
      .update(users)
      .set({ passwordHash, displayName: name, role })
      .where(eq(users.id, existing[0].id));
    console.log(`Updated user ${email} (role: ${role}).`);
  } else {
    await db.insert(users).values({
      email,
      passwordHash,
      displayName: name,
      role,
    });
    console.log(`Created user ${email} (role: ${role}).`);
  }

  await closeDb();
}

main().catch((err) => {
  console.error("create-user failed:", err);
  process.exit(1);
});
