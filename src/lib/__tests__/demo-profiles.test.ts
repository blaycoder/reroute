import { expect, it } from "vitest";
import { determineNextAction, leadingError } from "@/lib/rules-engine";
import { computeConfidenceCalibration, computeTopicProfile } from "@/lib/mastery";
import { getQuestionsByPurpose } from "@/data/question-bank";
import type { Attempt, Confidence } from "@/types/learner-state";

it("keeps a clear error priority but treats ties consistently in either order", () => {
  expect(leadingError(["careless", "procedural", "careless"])).toBe("careless");
  expect(leadingError(["procedural", "conceptual"])).toBeNull();
  expect(leadingError(["conceptual", "procedural"])).toBeNull();
  expect(leadingError([null])).toBeNull();
});

it("produces two actions from the same answers and pace when confidence changes", () => {
  const algebra = getQuestionsByPurpose("diagnostic").filter(q => q.topic === "Algebra");
  const tags = algebra.map((q, i) => q.distractors.find(d => d.option === "CAA"[i])?.errorType ?? null);
  const run = (confidence: Confidence) => {
    const attempts: Attempt[] = algebra.map((q, i) => ({
      questionId: q.id, selectedOption: "CAA"[i], correct: q.correctOption === "CAA"[i],
      responseTimeSeconds: 35, inferredConfidence: "medium", inferredMasterySignal: "flag",
      timestamp: "2026-12-18T00:00:00Z",
      telemetry: {
        statedConfidence: confidence, timeToFirstClickMs: 35000, totalDwellTimeMs: 35000,
        timeOnQuestionMs: 35000, optionSwitchCount: 0, hoverSequence: [],
        idleBeforeSubmitMs: 0, answerChanges: [], wasSubmitted: true, timedOut: false,
        timePressureSignal: "none",
      },
    }));
    const profile = computeTopicProfile(attempts, leadingError(tags));
    expect(profile.accuracy).toBeCloseTo(1/3);
    return { action: determineNextAction(profile, 45), gap: computeConfidenceCalibration(attempts) };
  };
  expect(run("high").action).toBe("misconception_check");
  expect(run("low").action).toBe("foundational_remediation");
  expect(run("high").gap).toBeLessThan(0);
  expect(run("low").gap).toBeGreaterThan(0);
});
