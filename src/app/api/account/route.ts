import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { accountId } from "@/lib/student-owner";
import { jsonError } from "@/lib/http";

export async function GET(request: Request) {
  const id = await accountId(request);
  if (!id) return jsonError("Sign in to continue", 401);
  const student = await db.orm.public.Student.first({ id });
  const latest = student && await db.orm.public.DiagnosticSession.where({ studentId: id })
    .orderBy((session) => session.startedAt.desc()).first();
  return NextResponse.json({
    resume: latest && student ? {
      studentId: id, diagnosticId: latest.id, targetScore: student.targetScore,
      completed: !!latest.completedAt,
    } : null,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
