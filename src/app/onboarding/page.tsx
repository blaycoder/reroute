"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiRecovery, useRetryCounter } from "@/components/ui/ApiRecovery";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Route, Infinity, BookOpen, LoaderCircle } from "lucide-react";
import styles from "./goal.module.css";
import { useToast } from "@/components/ui/Toast";
import {
  ApiUnavailableError,
  apiFetch,
  cacheResponse,
  clearCache,
} from "@/lib/api-client";

import type { DiagnosticStartResponse } from "@/types/api";


// Hands off to /diagnostic via sessionStorage key "reroute.diagnostic":
// { studentId, diagnosticId, targetScore }. The questions themselves are
// fetched one at a time by the diagnostic.
const STORAGE_KEY = "reroute.diagnostic";

// These three sentences appear word for word on the fingerprint screen too.
const PILLARS = [
  { name: "Accuracy", line: "How often you get it right." },
  {
    name: "Speed",
    line: "How quickly you solve, compared to the expected time.",
  },
  { name: "Confidence Calibration", line: "Whether you know what you know." },
] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const studentRef = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [targetScore, setTargetScore] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const retries = useRetryCounter();

  const parsedScore = Number(targetScore);
  const isValid =
    targetScore.trim() !== "" &&
    Number.isInteger(parsedScore) &&
    parsedScore >= 0 &&
    parsedScore <= 400;
  const showInlineError = touched && !isValid;

  const openModal = () => dialogRef.current?.showModal();

  const startDiagnostic = useCallback(async () => {
    setSubmitting(true);
    setFailed(false);
    try {
      // Reuse the new profile if starting its diagnostic needs a retry.
      if (!studentRef.current) {
        const student = await apiFetch<{ studentId: string }>(
          "/api/students",
          { targetScore: parsedScore, subject: "Mathematics" },
        );
        studentRef.current = student.studentId;
      }
      const data = await apiFetch<DiagnosticStartResponse>(
        "/api/diagnostic/start",
        { studentId: studentRef.current, targetScore: parsedScore, subject: "Mathematics" },
      );
      // A new student starts clean: nothing saved for anyone else carries over.
      clearCache();
      for (const key of ["reroute.fingerprint", "reroute.intervention", "reroute.verifyResult"]) {
        sessionStorage.removeItem(key);
      }
      cacheResponse(`/api/diagnostic/${data.diagnosticId}`, data);
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          studentId: data.studentId,
          diagnosticId: data.diagnosticId,
          targetScore: parsedScore,
        }),
      );
      router.push("/diagnostic");
    } catch (error) {
      if (error instanceof ApiUnavailableError) {
        setFailed(true);
        setSubmitting(false);
        return;
      }
      showToast({
        variant: "error",
        message: "We couldn't start your diagnostic. Please try again.",
      });
      setSubmitting(false);
    }
  }, [parsedScore, router, showToast]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting || !isValid) return;
    await startDiagnostic();
  };

  if (failed && !submitting) {
    return (
      <main className="flex min-h-screen flex-col justify-center bg-background px-lg">
        <div className="mx-auto w-full max-w-md">
          <ApiRecovery
            message="We couldn't start your diagnostic. Check your connection and try again."
            retryCount={retries.count}
            onRetry={() => {
              retries.bump();
              void startDiagnostic();
            }}
          />
        </div>
      </main>
    );
  }

  if (submitting) {
    return (
      <main
        aria-busy="true"
        className="flex min-h-screen flex-col justify-center bg-background px-lg"
      >
        <div className="mx-auto flex w-full max-w-md flex-col gap-lg">
          <LoaderCircle aria-hidden className="mx-auto motion-safe:animate-spin text-primary" size={38} />
          <p role="status" className="text-center text-h3 text-primary">Let’s first understand how you learn.</p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header>
        <Link href="/"><Route size={30} aria-hidden />ReRoute</Link>
        <Link href="/account">My account</Link>
        <Link href="/"><ArrowLeft size={18} aria-hidden />Back home</Link>
      </header>
      <div className={styles.wrap}>
        <section>
          <svg className={styles.rocket} aria-hidden viewBox="0 0 320 205" fill="none" stroke="#123832" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
            <ellipse cx="163" cy="111" rx="120" ry="86" fill="#ffe39b" stroke="none" />
            <path d="M21 185Q89 122 87 165T21 122Q9 67 71 72" strokeDasharray="5 10" strokeWidth="3"/>
            <g transform="translate(172 94) rotate(37)">
              <path fill="#ff9251" d="M-15 56Q-32 84 0 113Q32 84 15 56Z"/>
              <path fill="#ffda63" stroke="none" d="M-8 63Q-14 78 0 93Q14 78 8 63Z"/>
              <path fill="#42a684" d="M-29 3Q-61 18-54 67L-19 40H19L54 67Q61 18 29 3Z"/>
              <path fill="#fffdf4" d="M0-96Q-54-43-24 54H24Q54-43 0-96Z"/>
              <path fill="#ff9061" d="M0-96Q-19-76-25-51Q0-41 25-51Q19-76 0-96Z"/>
              <circle r="19" cy="-9" fill="#9ce4d4"/><path d="M-10-12l7-7" stroke="white"/>
              <path d="M-27 40h54M-22 55h44"/>
            </g>
            <path fill="#fff" d="M83 14q0 22 18 25-18 3-18 25-3-22-19-25 16-3 19-25ZM264 105q1 18 16 20-15 1-16 20-1-19-16-20 15-2 16-20Z"/>
            <path d="M291 60h18m-9-9v18M215 177h18m-9-9v18M52 97h17m-9-9v18"/>
          </svg>
          <h1>What’s your<br /> <span>target score?</span></h1>
          <p>Dream big or keep it simple. Pick a goal for your whole JAMB exam. Today we’ll focus on Maths.</p>
        </section>
        <form className={styles.card} onSubmit={handleSubmit} noValidate>
          <h2>JAMB Mathematics</h2>
          <div className={styles.info}><BookOpen size={17} aria-hidden />12 questions <Infinity size={17} aria-hidden />No time limit</div>
          <label htmlFor="target-score">My JAMB goal</label>
          <div className={styles.field}>
            <input id="target-score" type="number" min={0} max={400} step={1} inputMode="numeric"
              value={targetScore} placeholder="e.g. 280" required
              onChange={(event) => setTargetScore(event.target.value)}
              onBlur={() => setTouched(true)}
              aria-invalid={showInlineError} aria-describedby="score-help" />
            <span>/ 400</span>
          </div>
          <p id="score-help" role="status">{showInlineError ? "Enter a whole number from 0 to 400." : "Type your score or tap a goal below."}</p>
          <div className={styles.presets}>
            {[200, 250, 300, 350].map(score => (
              <button key={score} type="button" aria-pressed={isValid && score === parsedScore}
                onClick={() => setTargetScore(String(score))}>{score}</button>
            ))}
          </div>
          <button className={styles.start} type="submit" disabled={!isValid}>Let’s go <ArrowRight aria-hidden size={20} /></button>
          <button className={styles.help} type="button" onClick={openModal}>What will I learn about myself?</button>
        </form>
      </div>
        <dialog
          ref={dialogRef}
          aria-labelledby="why-reroute-title"
          onClick={(event) => {
            if (event.target === dialogRef.current) {
              dialogRef.current?.close();
            }
          }}
          className="w-full max-w-md rounded-md bg-surface p-xl text-left shadow-elevated backdrop:bg-textPrimary/40"
        >
          <h2
            id="why-reroute-title"
            className="font-heading text-h2 font-semibold text-textPrimary"
          >
            Your learning fingerprint
          </h2>
          <ul className="mt-lg flex flex-col gap-md">
            {PILLARS.map((pillar) => (
              <li key={pillar.name}>
                <span className="text-small font-semibold text-textPrimary">
                  {pillar.name}
                </span>
                <p className="text-small leading-relaxed text-textMuted">
                  {pillar.line}
                </p>
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            onClick={() => dialogRef.current?.close()}
            fullWidth
            className="mt-xl"
          >
            Close
          </Button>
        </dialog>
      </main>

  );
}
