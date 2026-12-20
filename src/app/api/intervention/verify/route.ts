import { owns } from "@/lib/student-owner";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getQuestion } from "@/data/question-bank";
import { clientTelemetrySchema, recordAttempt } from "@/lib/attempts";
import { computeLearnerProfile, pickPriorityTopic } from "@/lib/compute-profile";
import { db, nowIso } from "@/lib/db";
import { jsonError, parseBody } from "@/lib/http";
import type { StoredIntervention } from "@/lib/intervention-content";
import type { InterventionVerifyResponse } from "@/types/api";
import type { TopicProfile } from "@/types/learner-state";

const bodySchema = z.object({
  interventionId: z.string().min(1),
  reassessment: z
    .array(
      z.object({
        questionId: z.string().min(1),
        /** null only when the timer ran out with nothing selected. */
        selectedOption: z.enum(["A", "B", "C", "D"]).nullable(),
        telemetry: clientTelemetrySchema,
      }),
    )
    .min(1),
});

function nextPriorityTopic(
  byTopic: Record<string, TopicProfile>,
  finishedTopic: string,
): string | null {
  const remaining = Object.fromEntries(
    Object.entries(byTopic).filter(([topic]) => topic !== finishedTopic),
  );
  return pickPriorityTopic(remaining);
}

// Scores the reassessment on the server, records each answer as an attempt,
// then recomputes the learner profile. "Mastery" is the topic's accuracy across
// everything the student has answered, so mastery before and after are real
// numbers from real attempts — nothing here is scripted.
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

  // Validate the whole submission before writing any of its attempts.
  const answers = body.data.reassessment;
  const ids = new Set(answers.map(answer => answer.questionId));
  if (ids.size !== answers.length || ids.size !== stored.reassessmentQuestionIds.length ||
      stored.reassessmentQuestionIds.some(id => !ids.has(id) || !getQuestion(id)) ||
      answers.some(answer => !answer.selectedOption && !answer.telemetry.timedOut)) {
    return jsonError("Submit each assigned reassessment question exactly once", 400);
  }

  for (const item of answers) {
    const question = getQuestion(item.questionId);
    if (!question || !stored.reassessmentQuestionIds.includes(question.id)) {
      return jsonError("Reassessment question not found", 404);
    }
    // Repeating a verify call must not double-count an answer.
    const existing = await db.orm.public.Attempt.where({
      interventionId: intervention.id,
      questionId: question.id,
      purpose: "reassessment",
    }).first();
    if (existing) continue;

    const result = await recordAttempt({
      sessionId: stored.sessionId,
      studentId: intervention.studentId,
      question,
      purpose: "reassessment",
      interventionId: intervention.id,
      selectedOption: item.selectedOption,
      telemetry: item.telemetry,
    });
    if (!result.ok) return jsonError(result.error, result.status);
  }

  const state = await computeLearnerProfile(stored.sessionId);
  const byTopic = state.learnerProfile.byTopic;

  const masteryBefore = intervention.masteryBefore;
  const masteryAfter =
    intervention.masteryAfter ??
    Math.round((byTopic[intervention.topic]?.accuracy ?? masteryBefore) * 1000) /
      1000;
  const improved = masteryAfter > masteryBefore;

  if (!intervention.completedAt) {
    await db.orm.public.Intervention.where({ id: intervention.id }).update({
      completedAt: nowIso(),
      masteryAfter,
      improved: improved ? 1 : 0,
    });
  }

  const payload: InterventionVerifyResponse = {
    masteryBefore,
    masteryAfter,
    improved,
    nextPriorityTopic: nextPriorityTopic(byTopic, intervention.topic),
  };
  return NextResponse.json(payload);
}
