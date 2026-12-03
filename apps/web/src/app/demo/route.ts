import { NextResponse } from "next/server";
import { GUEST_DEMO_COOKIE } from "@/lib/guest-demo";

export const dynamic = "force-dynamic";

// GET /demo            -> family dashboard with fictional data
// GET /demo?view=patient -> patient view with fictional data
export function GET(request: Request) {
  const url = new URL(request.url);
  const destination = url.searchParams.get("view") === "patient" ? "/patient/today" : "/family/overview";
  const response = NextResponse.redirect(new URL(destination, url.origin), 303);
  response.cookies.set(GUEST_DEMO_COOKIE, "1", { path: "/", httpOnly: true, sameSite: "lax", secure: url.protocol === "https:", maxAge: 60 * 60 * 24 });
  return response;
}
