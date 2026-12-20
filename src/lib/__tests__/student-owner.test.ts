import { afterEach, expect, it, vi } from "vitest";
import { accountId, owns } from "../student-owner";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const request = new Request("https://example.org/api/account", {
  headers: { authorization: "Bearer example" },
});

it("links only the verified user to a stable account across devices", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.org");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test");
  const lookup = vi.fn(async () => Response.json({ id: "one", email_confirmed_at: "date" }));
  vi.stubGlobal("fetch", lookup);
  const id = await accountId(request);
  expect(id).toMatch(/^account-/);
  expect(await owns(request.clone(), id!)).toBe(true);
  lookup.mockResolvedValueOnce(Response.json({ id: "two", email_confirmed_at: "date" }));
  expect(await owns(request, id!)).toBe(false);
  lookup.mockResolvedValueOnce(Response.json({ id: "one" }));
  expect(await accountId(request)).toBeNull();
  lookup.mockResolvedValueOnce(new Response(null, {status: 401}));
  expect(await owns(request, id!)).toBe(false);
});
