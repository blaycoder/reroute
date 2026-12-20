import type { PracticeItem } from "@/types/api";
import type { Question } from "@/types/question";

// Server-only snapshot. Expose questions exclusively through toPracticeItem.
export interface StoredIntervention {
  /** The diagnostic session this intervention's attempts count toward. */
  sessionId: string;
  explanation?: string;
  workedExample?: string;
  generatedPractice?: Question;
  guidedQuestionId: string;
  practiceQuestionIds: string[];
  reassessmentQuestionIds: string[];
}

/** Strips the answer key and distractor metadata before a question leaves the server. */
export function toPracticeItem(question: Question): PracticeItem {
  return {
    id: question.id,
    questionText: question.questionText,
    options: question.options,
    estimatedTimeSeconds: question.estimatedTimeSeconds,
  };
}
