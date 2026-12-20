import { describe, expect, it } from "vitest";
import { calibrationTip, progressTitle, topicTip } from "@/lib/learning-feedback";
import type { TopicProfile } from "@/types/learner-state";

const topic: TopicProfile = {
  accuracy: 0.33, confidence: "high", errorType: "procedural",
  avgSpeedSeconds: 21, profileConfidence: 0.6, priorityScore: 0.8,
};

describe("learner feedback", () => {
  it("distinguishes underconfidence and overconfidence at the same gap", () => {
    expect(calibrationTip(-0.2)).toContain("confidence is ahead");
    expect(calibrationTip(0.2)).toContain("accuracy is ahead");
    expect(calibrationTip(0)).toContain("closely matches");
  });

  it("suggests a different next step when confidence changes", () => {
    expect(topicTip(topic)).toContain("fewer than half");
    expect(topicTip({ ...topic, confidence: "medium" })).toContain("one line");
    expect(topicTip({ ...topic, confidence: "low", accuracy: 1 })).toContain("every answer right");
  });

  it("does not celebrate a drop or treat full marks as a failure", () => {
    expect(progressTitle(0.2, 0.4)).toContain("improved");
    expect(progressTitle(1, 1)).toContain("100%");
    expect(progressTitle(0.5, 0.5)).toContain("steady");
    expect(progressTitle(0.7, 0.4)).toContain("revisit");
  });
});
