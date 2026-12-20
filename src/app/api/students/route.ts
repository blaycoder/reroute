import { accountId, newGuest } from "@/lib/student-owner";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, nowIso } from "@/lib/db";
import { jsonError, parseBody } from "@/lib/http";

const studentSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  targetScore: z.number().int().min(0).max(400),
  subject: z.literal("Mathematics"),
  targetExam: z.literal("JAMB").optional(),
});

export async function POST(request: Request) {
  const body = await parseBody(request, studentSchema);
  if (!body.ok) return jsonError("Invalid student details", 400, body.issues);
  const { name, targetScore, subject } = body.data;
  const account = await accountId(request);
  if (!account && request.headers.has("authorization")) return jsonError("Sign in again", 401);
  const guest = newGuest();
  const existing = account && await db.orm.public.Student.first({ id: account });
  if (existing) return NextResponse.json({ studentId: account });
  const student = await db.orm.public.Student.create({
    id: account ?? guest.id,
    ...(name ? { name } : {}),
    targetScore,
    targetExam: "JAMB",
    subjects: JSON.stringify([subject]),
    createdAt: nowIso(),
  });
  const response = NextResponse.json({ studentId: student.id }, { status: 201 });
  if (!account) guest.attach(response);
  return response;
}
