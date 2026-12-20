import { owns } from "@/lib/student-owner";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getQuestion } from "@/data/question-bank";
import { clientTelemetrySchema, recordAttempt } from "@/lib/attempts";
import { computeLearnerProfile } from "@/lib/compute-profile";
import { db } from "@/lib/db";
import { jsonError, parseBody } from "@/lib/http";
import type { StoredIntervention } from "@/lib/intervention-content";
import type { InterventionCheckPracticeResponse } from "@/types/api";

const bodySchema = z.object({
  interventionId: z.string().min(1),
  questionId: z.string().min(1),
  /** null only when the timer ran out with nothing selected. */
  selectedOption: z.enum(["A", "B", "C", "D"]).nullable(),
  telemetry: clientTelemetrySchema,
});

// Grades one practice answer on the server and stores it as an attempt, so the
// learner profile moves with every answer the student gives. Safe to repeat: a
// question already answered returns its recorded result.
export async function POST(request: Request) {
  const body = await parseBody(request, bodySchema);
  if (!body.ok) {
    return jsonError("Invalid request body", 400, body.issues);
  }

  const intervention = await db.orm.public.Intervention.first({
    id: body.data.interventionId,
  });
  if (!intervention || !(await owns(request, intervention.studentId))) return jsonError("Intervention not found", 404);

  const stored = JSON.parse(intervention.contentJson) as StoredIntervention;
  const question = stored.generatedPractice?.id === body.data.questionId
    ? stored.generatedPractice
    : getQuestion(body.data.questionId);
  if (!question || !stored.practiceQuestionIds.includes(question.id)) {
    return jsonError("Practice question not found", 404);
  }

  const feedbackFor = (selectedOption: string | null, correct: boolean): InterventionCheckPracticeResponse => {
    const mistake = question.distractors.find(d => d.option === selectedOption);
    return {
      correct, selectedOption,
      feedback: mistake ? mistake.explanation : question.explanation,
    };
  };

  const existing = await db.orm.public.Attempt.where({
    interventionId: intervention.id,
    questionId: question.id,
    purpose: "practice",
  }).first();
  if (existing) {
    return NextResponse.json(feedbackFor(existing.selectedOption ?? null, existing.correct === 1));
  }

  const result = await recordAttempt({
    sessionId: stored.sessionId,
    studentId: intervention.studentId,
    question,
    purpose: "practice",
    interventionId: intervention.id,
    selectedOption: body.data.selectedOption,
    telemetry: body.data.telemetry,
  });
  if (!result.ok) return jsonError(result.error, result.status);

  await computeLearnerProfile(stored.sessionId);

  return NextResponse.json(feedbackFor(body.data.selectedOption, result.correct));
}
