// Runs a real PostgreSQL 17 server for local development — no Docker, no root, no cloud account.
// Data persists in <repo>/.data/postgres. Stop with Ctrl+C.
//
//   bun run db:local
//   DATABASE_URL=postgres://hale:hale@127.0.0.1:54329/hale
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";
import postgres from "postgres";
import { applySchema } from "./db-migrate";

const port = Number(process.env.LOCAL_DB_PORT ?? 54329);
const dataDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../../.data/postgres");
const credentials = { user: "hale", password: "hale" };
const database = "hale";
const url = `postgres://${credentials.user}:${credentials.password}@127.0.0.1:${port}/${database}`;

const server = new EmbeddedPostgres({
  databaseDir: dataDir,
  port,
  ...credentials,
  persistent: true,
  // Bun skips package install scripts, so recreate the binary's shared-library symlinks at runtime.
  autoRehydrateSymlinks: true,
  onLog: () => {},
  onError: (error) => console.error("[postgres]", error instanceof Error ? error.message : String(error)),
});

if (!existsSync(resolve(dataDir, "PG_VERSION"))) {
  console.log(`Initialising a new local database in ${dataDir}`);
  await server.initialise();
}
await server.start();

const admin = postgres(`postgres://${credentials.user}:${credentials.password}@127.0.0.1:${port}/postgres`, { ssl: false, onnotice: () => {} });
const exists = await admin`SELECT 1 FROM pg_database WHERE datname = ${database}`;
if (!exists.length) await admin.unsafe(`CREATE DATABASE ${database}`);
await admin.end();

await applySchema(url);

console.log(`\nLocal Postgres is running.\n  DATABASE_URL=${url}\nPress Ctrl+C to stop.\n`);

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  await server.stop();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
setInterval(() => {}, 1 << 30);
