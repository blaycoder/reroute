import { beforeEach, describe, expect, it, vi } from "vitest";
import { QUESTION_BANK, getQuestion } from "@/data/question-bank";
import { listInterventionTemplates } from "@/data/interventions";
import { coaching, retrieveNote } from "@/data/learning-notes";
import { generateText } from "@/lib/llm";
import { personalizeLesson } from "@/lib/ai-lesson";
import { diagnoseMisconception, type DiagnosisInput } from "@/lib/ai-diagnosis";
import { buildVariant } from "@/lib/practice-variant";
import { toPracticeItem } from "@/lib/intervention-content";
import type { NextAction } from "@/lib/rules-engine";
import type { TopicProfile } from "@/types/learner-state";

vi.mock("@/lib/llm", () => ({ generateText: vi.fn() }));
const mock = vi.mocked(generateText);
const template = listInterventionTemplates()[0];
const profile: TopicProfile = {
  accuracy: 0.3, confidence: "high", avgSpeedSeconds: 22, errorType: "procedural",
  priorityScore: 0.8, profileConfidence: 0.6,
};
const valid = {
  explanation: "Track the signs as you work through the brackets.",
  reflection: "Which sign goes with the last term?", n: 7, m: 3,
};
const response = (value: object) => ({ text: JSON.stringify(value), provider: "openai" as const });
beforeEach(() => mock.mockReset());

describe("grounded lessons", () => {
  it("covers every tagged concept and refuses unrelated material", () => {
    for (const q of QUESTION_BANK) expect(retrieveNote(q)).toBeDefined();
    expect(retrieveNote({ ...QUESTION_BANK[0], subtopic: "other" })).toBeUndefined();
  });

  it("retries invalid JSON and retains a server-owned answer key", async () => {
    mock.mockResolvedValueOnce({ text: "invalid", provider: "openai" })
      .mockResolvedValueOnce(response(valid));
    const lesson = await personalizeLesson(template, profile, "accuracy_intervention", "Sign error");
    expect(mock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(mock.mock.calls[0][0].user)).toMatchObject({
      action: "accuracy_intervention", grounding: { misconception: "Sign error" },
    });
    expect(lesson.explanation).toContain(valid.explanation);
    expect(lesson.practiceQuestionIds).toHaveLength(3);
    if (!("generatedPractice" in lesson)) throw Error("Expected a generated question");
    const q = lesson.generatedPractice;
    expect(q.options[q.correctOption]).toBe("$-7x + 21$");
    expect(Object.keys(toPracticeItem(q)).sort()).toEqual(["estimatedTimeSeconds", "id", "options", "questionText"]);
  });

  it("rejects attempts to change action, reveal answers or use invalid inputs", async () => {
    for (const bad of [{ action: "timed_practice" }, { n: 99 }, { explanation: "The answer is 21." }]) {
      mock.mockReset().mockResolvedValue(response({ ...valid, ...bad }));
      const lesson = await personalizeLesson(template, profile, "accuracy_intervention", null);
      expect(lesson.practiceQuestionIds).toEqual(template.practiceQuestionIds);
      expect(mock).toHaveBeenCalledTimes(2);
    }
  });

  it("keeps all nine strategies usable offline", async () => {
    mock.mockResolvedValue(null);
    for (const action of Object.keys(coaching) as NextAction[]) {
      const lesson = await personalizeLesson(template, profile, action, null);
      expect(lesson.explanation).toContain(coaching[action]);
      expect(lesson.workedExample).toBe(template.workedExample);
    }
  });

  it("keeps all allowed maths variants unambiguous", () => {
    for (const t of listInterventionTemplates()) {
      const base = getQuestion(t.practiceQuestionIds[0])!;
      for (let n = 5; n <= 9; n++) for (let m = 2; m <= 4; m++) {
        const q = buildVariant(base, n, m);
        expect(new Set(Object.values(q.options)).size).toBe(4);
        expect(q.concept).toBe(base.concept);
        expect(q.distractors).toHaveLength(3);
        expect(q.distractors.some(d => d.option === q.correctOption)).toBe(false);
        expect(QUESTION_BANK.some(item => item.questionText === q.questionText)).toBe(false);
      }
    }
  });

  it("keeps fixed error tags and never sends the selected answer", async () => {
    const input: DiagnosisInput = {
      concept: "distributing_negative_coefficient",
      rule: "Multiply each term", selectedAnswer: "PRIVATE_VALUE", estimatedTimeSeconds: 30,
      knownMisconception: "Sign error", priorErrorType: "procedural",
      inferredConfidence: "high", recentAttempts: [],
      telemetry: {
        timeToFirstClickMs: 200, totalDwellTimeMs: 300, optionSwitchCount: 0,
        hoverSequence: [], idleBeforeSubmitMs: 100, answerChanges: [], wasSubmitted: true,
        timeOnQuestionMs: 300, timedOut: false, timePressureSignal: "none", statedConfidence: "low",
      },
    };
    const hint = { encouragement: "Keep going!", hint: "Check the signs.", question: "Which term changes sign?" };
    mock.mockResolvedValueOnce(response({ ...hint, errorType: "careless" })).mockResolvedValueOnce(response(hint));
    const result = await diagnoseMisconception(input);
    expect(result).toMatchObject({ source: "ai", errorType: "procedural", overrodePrior: false });
    expect(result.diagnosis).toContain("sign error");
    expect(mock.mock.calls[0][0].user).not.toContain("PRIVATE_VALUE");
    expect(JSON.parse(mock.mock.calls[0][0].user).confidence).toBe("low");
  });
});
