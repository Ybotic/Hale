// Provider-neutral PostgreSQL configuration. Server and script use only — never import from client components.
// DATABASE_URL is preferred; TIGERDATA_DATABASE_URL is still honored for older environments.

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export function databaseUrl(env: Record<string, string | undefined> = process.env): string | undefined {
  return env.DATABASE_URL || env.TIGERDATA_DATABASE_URL || undefined;
}

export function isLocalDatabase(url: string): boolean {
  try { return LOCAL_HOSTS.has(new URL(url).hostname); } catch { return false; }
}

// Hosted Postgres (Neon, Supabase, Tiger, RDS…) needs TLS; a local dev server does not.
// DATABASE_SSL=disable|require overrides the inference.
export function databaseSsl(url: string, override = process.env.DATABASE_SSL): "require" | false {
  if (override === "disable" || override === "false") return false;
  if (override === "require" || override === "true") return "require";
  const sslmode = (() => { try { return new URL(url).searchParams.get("sslmode"); } catch { return null; } })();
  if (sslmode === "disable") return false;
  return isLocalDatabase(url) ? false : "require";
}
