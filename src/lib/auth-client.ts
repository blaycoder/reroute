import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const authEnabled = Boolean(url && key);

let client: ReturnType<typeof createClient> | undefined;
export function studentAuth() {
  if (!url || !key || typeof window === "undefined") return null;
  client ??= createClient(url, key, { auth: { flowType: "pkce" } });
  return client.auth;
}
