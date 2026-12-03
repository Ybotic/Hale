// Applies db/schema.sql (idempotent) to DATABASE_URL — works for local and hosted Postgres without psql.
//
//   bun run db:migrate
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvConfig } from "@next/env";
import postgres from "postgres";
import { databaseSsl, databaseUrl } from "../src/lib/database-url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(scriptDir, "../../../db/schema.sql");

export async function applySchema(url: string) {
  const sql = postgres(url, { ssl: databaseSsl(url), max: 1, onnotice: () => {} });
  try {
    await sql.unsafe(readFileSync(schemaPath, "utf8"));
    const [{ count }] = await sql`SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema = 'public'`;
    console.log(`Schema applied (${count} tables).`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  loadEnvConfig(resolve(scriptDir, ".."), true);
  const url = databaseUrl();
  if (!url) {
    console.error("Set DATABASE_URL first (see apps/web/.env.example).");
    process.exit(1);
  }
  await applySchema(url);
}
