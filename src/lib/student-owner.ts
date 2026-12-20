import { createHash, randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import type { NextResponse } from "next/server";

const cookie = "reroute-guest";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export function newGuest() {
  const secret = randomBytes(32).toString("hex");
  return {
    id: "guest-" + hash(secret),
    attach(response: NextResponse) {
      response.cookies.set(cookie, secret, {
        httpOnly: true, sameSite: "lax", path: "/",
        secure: process.env.NODE_ENV === "production",
      });
    },
  };
}

// Never accept a student ID as proof of identity. Failed bearer authentication
// must never silently switch a signed-in learner to a guest profile.
export async function accountId(request: Request) {
  const authorization = request.headers.get("authorization");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !apikey || !authorization?.startsWith("Bearer ")) return null;
  const response = await fetch(new URL("/auth/v1/user", url), {
    headers: { authorization, apikey }, cache: "no-store", redirect: "error",
  });
  if (!response.ok) return null;
  const user = await response.json();
  if (!user.email_confirmed_at || typeof user.id !== "string" || !user.id) return null;
  return "account-" + hash(url + "/" + user.id);
}

export async function owns(request: Request, id: string) {
  if (request.headers.has("authorization")) return id === await accountId(request);
  const secret = new NextRequest(request.url, { headers: request.headers }).cookies.get(cookie)?.value;
  return !!secret && id === "guest-" + hash(secret);
}
