import { expect, it, vi } from "vitest";
import { POST } from "@/app/api/diagnostic/answer/route";
import { GET } from "@/app/api/diagnostic/[diagnosticId]/route";
import type { DiagnosticProgress } from "@/types/api";

import { NextResponse } from "next/server";
import { newGuest } from "@/lib/student-owner";

const guest = newGuest();
const responseCookie = NextResponse.json({});
guest.attach(responseCookie);
const headers = { cookie: responseCookie.headers.get("set-cookie")!.split(";")[0] };

// Exercise the actual route handlers, grading, telemetry and adaptive router.
// Only the storage boundary is replaced so these tests never touch learner data.
const rows = vi.hoisted(() => [] as { telemetryJson: string; inferredConfidence: string }[]);
vi.mock("@/lib/db", () => ({
  db: { orm: { public: {
    DiagnosticSession: { first: async () => ({ id: "session", studentId: guest.id }) },
    Attempt: {
      create: async (row: typeof rows[number]) => rows.push(row),
      where: () => ({ orderBy: () => ({ all: async () => [...rows] }) }),
    },
  } } },
  newId: () => String(rows.length),
  nowIso: () => new Date().toISOString(),
}));

async function resume(): Promise<DiagnosticProgress> {
  const response = await GET(new Request("http://localhost/api/diagnostic/session", { headers }), {
    params: { diagnosticId: "session" },
  });
  return response.json();
}

function send(body: object) {
  return POST(new Request("http://localhost/api/diagnostic/answer", {
    headers, method: "POST", body: JSON.stringify(body),
  }));
}

it("requires confidence, resumes saved answers and finishes after 12 unique questions", async () => {
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    const progress = await resume();
    expect(progress.answered).toBe(i);
    expect(progress.total).toBe(12);
    expect(progress.question).not.toHaveProperty("correctOption");
    expect(progress.question).not.toHaveProperty("distractors");
    const questionId = progress.question!.id;
    seen.add(questionId);
    const answer = {
      diagnosticId: "session", questionId, selectedOption: "B",
      telemetry: {
        timeToFirstClickMs: 80000, totalDwellTimeMs: 80000,
        optionSwitchCount: 0, hoverSequence: [], idleBeforeSubmitMs: 500,
        answerChanges: [], wasSubmitted: true, timeOnQuestionMs: 80000, timedOut: false,
      },
    };
    if (!i) {
      expect((await send(answer)).status).toBe(400);
      expect((await send({ ...answer, confidence: "unknown" })).status).toBe(400);
      expect((await send({ ...answer, confidence: "low", selectedOption: null })).status).toBe(400);
      expect((await send({ ...answer, confidence: "low", telemetry: {
        ...answer.telemetry, timedOut: true,
      } })).status).toBe(400);
      expect(rows).toHaveLength(0);
    }
    const confidence = ["high", "low", "medium"][i % 3];
    const saved = await send({ ...answer, confidence });
    expect(saved.status).toBe(200);
    expect((await saved.json()).progress).toEqual(await resume());
    expect((await send({ ...answer, confidence })).status).toBe(200);
    expect(rows).toHaveLength(i + 1);
    expect(JSON.parse(rows[i].telemetryJson)).toMatchObject({
      statedConfidence: confidence, timeOnQuestionMs: 80000,
    });
    expect(rows[i].inferredConfidence).toBeTruthy();
  }
  expect(seen.size).toBe(12);
  expect(await resume()).toMatchObject({ answered: 12, question: null });
});

it("denies access to another browser even with a known diagnostic ID", async () => {
  const response = await GET(new Request("http://localhost/api/diagnostic/session", {
    headers: { cookie: "reroute-guest=" + guest.id },
  }), { params: { diagnosticId: "session" } });
  expect(response.status).toBe(404);
});
