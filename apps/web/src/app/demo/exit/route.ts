import { NextResponse } from "next/server";
import { GUEST_DEMO_COOKIE } from "@/lib/guest-demo";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const url = new URL(request.url);
  const destination = url.searchParams.get("to") === "signup" ? "/signup" : "/";
  const response = NextResponse.redirect(new URL(destination, url.origin), 303);
  response.cookies.delete(GUEST_DEMO_COOKIE);
  return response;
}
