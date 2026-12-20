import { describe, expect, it, vi } from "vitest";
import { POST as createStudent } from "@/app/api/students/route";
import { POST as complete } from "@/app/api/diagnostic/complete/route";
import { POST as verify } from "@/app/api/intervention/verify/route";
import { getQuestionsByPurpose } from "@/data/question-bank";

import { NextResponse } from "next/server";
import { newGuest } from "@/lib/student-owner";

const guest = newGuest();
const responseCookie = NextResponse.json({});
guest.attach(responseCookie);
const headers = { cookie: responseCookie.headers.get("set-cookie")!.split(";")[0] };

const ids = getQuestionsByPurpose("reassessment").slice(0, 2).map(q => q.id);
const create = vi.hoisted(() => vi.fn(async (data: { id: string }) => data));
vi.mock("@/lib/db", () => ({
  newId: () => "test-id",
  nowIso: () => "2026-12-17T12:00:00Z",
  db: { orm: { public: {
    Student: { create },
    DiagnosticSession: { first: async () => ({ id: "session", studentId: guest.id }) },
    Attempt: { where: () => ({ aggregate: async () => ({ attemptCount: 11 }) }) },
    Intervention: { first: async () => ({
      studentId: guest.id, contentJson: JSON.stringify({ reassessmentQuestionIds: ids }),
    }) },
  } } },
}));

function request(data: object) {
  return new Request("http://localhost", { headers, method: "POST", body: JSON.stringify(data) });
}

describe("student and session contracts", () => {
  it("creates a JAMB Mathematics student and returns only the id", async () => {
    const response = await createStudent(request({ targetScore: 280, subject: "Mathematics" }));
    expect(response.status).toBe(201);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(await response.json()).toEqual({ studentId: expect.stringMatching(/^guest-/) });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      targetExam: "JAMB", targetScore: 280, subjects: '["Mathematics"]',
    }));
  });

  it.each([-1, 401, 2.5, "280"])("rejects an invalid goal %s", async targetScore => {
    expect((await createStudent(request({ targetScore, subject: "Mathematics" }))).status).toBe(400);
  });

  it("keeps the diagnostic open after eleven answers", async () => {
    expect((await complete(request({ diagnosticId: "session" }))).status).toBe(409);
  });

  it("rejects missing and repeated questions before recording reassessment attempts", async () => {
    const answer = {
      questionId: ids[0], selectedOption: "B",
      telemetry: {
        timeToFirstClickMs: 3000, totalDwellTimeMs: 3000, timeOnQuestionMs: 3000,
        optionSwitchCount: 0, hoverSequence: [], idleBeforeSubmitMs: 0,
        answerChanges: [], wasSubmitted: true, timedOut: false,
      },
    };
    for (const reassessment of [[answer], [answer, answer]]) {
      expect((await verify(request({ interventionId: "lesson", reassessment }))).status).toBe(400);
    }
  });
});
