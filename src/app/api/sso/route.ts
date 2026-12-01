import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, computeAuthToken } from "@/lib/auth";
import { isValidSsoToken, safeNext } from "@/lib/sso";

// Opened from Hila's dashboard: a valid token signs her in without the passcode.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  if (!(await isValidSsoToken(searchParams.get("t"), "attendance"))) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const response = NextResponse.redirect(new URL(safeNext(searchParams.get("next")), request.url));
  response.cookies.set(AUTH_COOKIE, await computeAuthToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
