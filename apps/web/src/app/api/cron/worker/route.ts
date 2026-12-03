import { timingSafeEqual } from "node:crypto";
import { runWorkerTick } from "@/lib/server/processing-worker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Leave headroom under maxDuration so an in-flight job can finish before the function is stopped.
const TICK_BUDGET_MS = 200_000;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const result = await runWorkerTick(TICK_BUDGET_MS);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("Hale scheduled worker failed", { message: error instanceof Error ? error.message : "unknown_error" });
    return Response.json({ ok: false }, { status: 500 });
  }
}
