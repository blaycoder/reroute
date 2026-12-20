import { z } from "zod";
import { generateText } from "@/lib/llm";
import { inferErrorType } from "@/lib/rules-engine";
import type {
  AIDiagnosis,
  AttemptTelemetry,
  Confidence,
  ErrorType,
} from "@/types/learner-state";

// Only educational copy is generated. The tagged misconception drives classification.

export interface RecentAttempt {
  concept: string;
  correct: boolean;
  /** The named misconception of the wrong option chosen, when there was one. */
  misconception: string | null;
  inferredConfidence: Confidence;
}

export interface DiagnosisInput {
  concept: string;
  rule?: string;
  cue?: string;
  /** Text of the option the student chose; null when time ran out with none. */
  selectedAnswer: string | null;
  estimatedTimeSeconds: number;
  /** Named misconception of the chosen distractor, from the question bank. */
  knownMisconception: string | null;
  /** The distractor's pre-tagged error type — fixed by the question bank. */
  priorErrorType: ErrorType | null;
  telemetry: AttemptTelemetry;
  inferredConfidence: Confidence;
  recentAttempts: RecentAttempt[];
}

const sentence = z.string().trim().min(8).max(86)
  .refine(text => !/[0-9=$<>\\^{}]|https?:|\b(answer|option|choice)\b/i.test(text));
const schema = z.object({
  encouragement: sentence.refine(text => /[.!]$/.test(text)),
  hint: sentence.refine(text => text.endsWith(".")),
  question: sentence.refine(text => text.endsWith("?")),
}).strict();

function focus(input: DiagnosisInput) {
  return input.knownMisconception
    ? "One possible slip is " + input.knownMisconception.toLowerCase() + "."
    : "One step may need a second look.";
}

/** Deterministic diagnosis from the distractor mapping alone. */
export function fallbackDiagnosis(input: DiagnosisInput): AIDiagnosis {
  if (input.selectedAnswer === null) {
    return {
      diagnosis:
        "Time ran out before you chose an answer, so we can't tell which step it slipped at — we'll watch your pace on this topic.",
      errorType: "procedural",
      confidence: 0.4,
      overrodePrior: false,
      reasoning: "Fallback: timed out with no selection.",
      source: "fallback",
    };
  }

  const errorType =
    input.priorErrorType ??
    inferErrorType({
      correct: false,
      inferredConfidence: input.telemetry.statedConfidence ?? input.inferredConfidence,
      responseTimeSeconds: Math.round(input.telemetry.timeOnQuestionMs / 1000),
      estimatedTimeSeconds: input.estimatedTimeSeconds,
      optionSwitchCount: input.telemetry.optionSwitchCount,
    }) ??
    "application";

  const diagnosis = [
    "You can work through this step by step.",
    focus(input),
    input.cue ?? "Which step would you check first?",
  ].join(" ");

  return {
    diagnosis, errorType,
    confidence: input.priorErrorType ? 0.6 : 0.4,
    overrodePrior: false,
    reasoning: "Based on the selected option and recorded behaviour.",
    source: "fallback",
  };
}

export async function diagnoseMisconception(input: DiagnosisInput): Promise<AIDiagnosis> {
  const fallback = fallbackDiagnosis(input);
  if (!input.selectedAnswer || !input.rule) return fallback;
  const user = JSON.stringify({
    concept: input.concept, rule: input.rule, misconception: input.knownMisconception,
    cue: input.cue, confidence: input.telemetry.statedConfidence ?? input.inferredConfidence,
    recent: input.recentAttempts.filter(item => item.concept === input.concept),
  });
  for (let i = 0; i < 2; i++) {
    const reply = await generateText({
      system: [
        "Give a JAMB Maths learner a Socratic hint. Do not introduce any fact not present in the grounding material.",
        "No answers, calculations, digits, option letters or equations. Each field is one short sentence under 85 characters.",
        'Return only JSON {"encouragement":"...!","hint":"... .","question":"...?"}.',
      ].join(" "),
      user, temperature: 0.2, maxTokens: 180,
    });
    if (!reply) break;
    try {
      const { encouragement, hint, question } = schema.parse(JSON.parse(reply.text));
      const diagnosis = [encouragement, focus(input), hint, question].join(" ");
      if (diagnosis.length <= 280) return { ...fallback, diagnosis, source: "ai" };
    } catch {
      // Invalid content never reaches the student.
    }
  }
  return fallback;
}
