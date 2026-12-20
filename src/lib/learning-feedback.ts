import type { TopicProfile } from "@/types/learner-state";

export function topicTip(profile: TopicProfile): string {
  if (profile.accuracy === 1) {
    return profile.confidence === "low"
      ? "You got every answer right here. Try explaining one step aloud to build trust in your method."
      : "Every answer here was right. Try a fresh example to keep the skill sharp.";
  }
  if (profile.confidence === "high" && profile.accuracy < 0.5) {
    return "You felt sure on this topic, but fewer than half your answers were right. Check your first step against the example.";
  }
  if (profile.confidence === "low" && profile.accuracy >= 0.7) {
    return "You’re getting most answers right. Try the next example before looking at the working.";
  }
  switch (profile.errorType) {
    case "conceptual": return "Start with the rule. See why it works before trying the next question.";
    case "procedural": return "Work through the example one line at a time. Check where your steps differ.";
    case "application": return "Write down what you know and what you need to find before choosing a method.";
    case "careless": return "Give the signs and numbers a second look before you submit.";
    default: return "Try a worked example, then solve a similar question on your own.";
  }
}

export function calibrationTip(gap: number): string {
  if (Math.abs(gap) < 0.05) return "Your confidence closely matches your accuracy overall.";
  return gap < 0
    ? "Your confidence is ahead of your accuracy. Double-check answers that feel easy."
    : "Your accuracy is ahead of your confidence. Notice which steps you already get right.";
}

export function progressTitle(before: number, after: number): string {
  if (after > before) return "You improved!";
  if (after === 1) return "Still at 100%!";
  if (after === before) return "Holding steady";
  return "Let’s revisit this one";
}
