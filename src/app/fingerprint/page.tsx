"use client";

import { LearningPage } from "@/components/ui/LearningPage";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import {
  ApiRecovery,
  SavedContentNotice,
  useRetryCounter,
} from "@/components/ui/ApiRecovery";
import { ApiUnavailableError, apiFetch, readCached } from "@/lib/api-client";
import { AIDiagnosisCard } from "@/components/fingerprint/AIDiagnosisCard";
import { FingerprintBar } from "@/components/fingerprint/FingerprintBar";
import { PriorityCallout } from "@/components/fingerprint/PriorityCallout";
import { cn, FOCUS_RING } from "@/design/utils";
import { tokens } from "@/design/tokens";
import type {
  DiagnosticCompleteResponse,
  FingerprintResponse,
} from "@/types/api";
import { TopicBreakdown } from "@/components/fingerprint/TopicBreakdown";
import { calibrationTip, topicTip } from "@/lib/learning-feedback";

const DIAGNOSTIC_KEY = "reroute.diagnostic";
const FINGERPRINT_KEY = "reroute.fingerprint";
const INTERVENTION_KEY = "reroute.intervention";

type StoredComplete = DiagnosticCompleteResponse;


export default function FingerprintPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [phase, setPhase] = useState<"booting" | "ready">("booting");
  const [data, setData] = useState<FingerprintResponse | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [usingSaved, setUsingSaved] = useState(false);
  const retries = useRetryCounter();
  const studentIdRef = useRef<string | null>(null);

  const fingerprintPath = (id: string) => `/api/learner/${id}/fingerprint`;

  const load = useCallback(
    async (id: string) => {
      setFailed(false);
      try {
        const fetched = await apiFetch<FingerprintResponse>(
          fingerprintPath(id),
          undefined,
          { cache: true },
        );
        setData(fetched);
        setStudentId(id);
        setUsingSaved(false);
        setPhase("ready");
      } catch (error) {
        if (error instanceof ApiUnavailableError) {
          setFailed(true);
          return;
        }
        showToast({
          variant: "error",
          message: "We couldn't load your fingerprint yet. Complete a diagnostic first.",
        });
        router.replace("/onboarding");
      }
    },
    [router, showToast],
  );

  useEffect(() => {
    const diagnosticRaw = sessionStorage.getItem(DIAGNOSTIC_KEY);
    const fingerprintRaw = sessionStorage.getItem(FINGERPRINT_KEY);
    const storedStudentId = diagnosticRaw
      ? ((JSON.parse(diagnosticRaw) as { studentId?: string }).studentId ?? null)
      : null;
    studentIdRef.current = storedStudentId;

    if (fingerprintRaw) {
      const stored = JSON.parse(fingerprintRaw) as StoredComplete;
      setData({ ...stored.learnerProfile, priorityTopic: stored.priorityTopic });
      setStudentId(storedStudentId);
      setPhase("ready");
      return;
    }

    if (!storedStudentId) {
      router.replace("/onboarding");
      return;
    }

    void load(storedStudentId);
  }, [load, router]);

  const resetRetries = retries.reset;
  useEffect(() => {
    if (!failed) resetRetries();
  }, [failed, resetRetries]);

  const handleRetry = () => {
    retries.bump();
    if (studentIdRef.current) void load(studentIdRef.current);
  };

  // The student's own last fingerprint, offered only after repeated retries.
  const savedFingerprint =
    failed && studentIdRef.current
      ? readCached<FingerprintResponse>(fingerprintPath(studentIdRef.current))
      : null;

  const resumeFromSaved = () => {
    if (!savedFingerprint) return;
    setData(savedFingerprint);
    setStudentId(studentIdRef.current);
    setUsingSaved(true);
    setFailed(false);
    setPhase("ready");
  };

  const accuracy = data ? Math.round(data.overall.accuracy * 100) : 0;
  const speedScore = data ? Math.round(data.overall.speedScore ?? 0) : 0;
  const calibration = data
    ? Math.round(100 * (1 - Math.min(1, Math.abs(data.overall.confidenceCalibration))))
    : 0;
  const readiness = data?.readinessIndex ?? 0;

  const priorityTopic = data?.priorityTopic ?? null;
  const priorityProfile = priorityTopic ? data?.byTopic[priorityTopic] : undefined;
  const priorityScore = Math.min(1, priorityProfile?.priorityScore ?? 0);


  const handleFix = useCallback(() => {
    if (!data || !priorityTopic || !studentId) return;
    sessionStorage.setItem(
      INTERVENTION_KEY,
      JSON.stringify({ studentId, topic: priorityTopic }),
    );
    router.push("/intervention");
  }, [data, priorityTopic, studentId, router]);

  if (failed) {
    return (
      <LearningPage stage="fingerprint">
        <div className="mx-auto w-full max-w-md">
          <ApiRecovery
            retryCount={retries.count}
            onRetry={handleRetry}
            onUseCached={savedFingerprint ? resumeFromSaved : undefined}
          />
        </div>
      </LearningPage>
    );
  }

  if (phase === "booting") {
    return (
      <LearningPage stage="fingerprint" aria-busy="true">
        <div className="mx-auto flex w-full max-w-md flex-col gap-lg">
          <Skeleton variant="line" className="w-2/3" />
          <Skeleton variant="card" />
          <Skeleton variant="line" />
          <Skeleton variant="line" />
        </div>
      </LearningPage>
    );
  }

  if (!data) return null;

  return (
    <LearningPage stage="fingerprint">
      <div className="mx-auto flex w-full max-w-md flex-col">

        <h1 className="mt-xl font-heading text-h1 font-semibold leading-tight text-textPrimary">
          Your learning fingerprint
        </h1>
        <p className="mt-sm text-body leading-relaxed text-textMuted">
          Here’s where you’re doing well and what to practise next.
        </p>

        {usingSaved && <SavedContentNotice className="mt-md self-start" />}
        {priorityTopic && priorityProfile && (
          <PriorityCallout
            className="mt-xl"
            topic={priorityTopic}
            misconception={topicTip(priorityProfile)}
            reason={`Accuracy ${Math.round(priorityProfile.accuracy * 100)}% · ${Math.round(priorityProfile.avgSpeedSeconds)}s per question · ${priorityProfile.confidence} confidence`}
            impact={priorityScore}
            actionLabel={priorityProfile.accuracy === 1 ? "Practise again" : "Fix this first"}
            onAction={handleFix}
          />
        )}
        {data.headlineDiagnosis && (
          <AIDiagnosisCard className="mt-xl" diagnosis={data.headlineDiagnosis} />
        )}

        <Card className="mt-xl">
          <div className="flex items-center justify-between gap-sm">
            <span className="text-small text-textMuted">Readiness Index</span>
            <button
              type="button"
              onClick={() => setTooltipOpen((open) => !open)}
              aria-expanded={tooltipOpen}
              aria-describedby={tooltipOpen ? "readiness-tooltip" : undefined}
              aria-label="What is the Readiness Index?"
              className={cn(
                "flex h-xxxl w-xxxl items-center justify-center rounded-full text-textMuted transition duration-micro ease-out hover:bg-surfaceMuted",
                FOCUS_RING,
              )}
            >
              <HelpCircle className="h-lg w-lg" aria-hidden />
            </button>
          </div>
          <p className="font-heading text-h1 font-semibold text-textPrimary">
            {readiness}
            <span className="text-h3 text-textMuted">/100</span>
          </p>
          {tooltipOpen && (
            <p
              id="readiness-tooltip"
              className="mt-sm text-small leading-relaxed text-textMuted"
            >
              Based on demonstrated accuracy, consistency, and confidence
              calibration — not a predicted JAMB score.
            </p>
          )}
        </Card>

        <div className="mt-xl flex flex-col gap-lg">
          <div className="flex flex-col gap-xs">
            <FingerprintBar
              label="Accuracy"
              value={accuracy}
              delayMs={0}
            />
            <p className="text-small text-textMuted">How often you get it right.</p>
          </div>
          <div className="flex flex-col gap-xs">
            <FingerprintBar
              label="Speed"
              value={speedScore}
              delayMs={tokens.motion.durations.micro}
            />
            <p className="text-small text-textMuted">
              You averaged {Math.round(data.overall.avgSpeedSeconds)} seconds per question. This compares your pace with the expected time.
            </p>
          </div>
          <div className="flex flex-col gap-xs">
            <FingerprintBar
              label="Confidence Calibration"
              value={calibration}
              delayMs={tokens.motion.durations.micro * 2}
            />
            <p className="text-small text-textMuted">{calibrationTip(data.overall.confidenceCalibration)}</p>
          </div>
        </div>

        <TopicBreakdown profiles={data.byTopic} priority={priorityTopic} />

        <Button
          variant="ghost"
          fullWidth
          className="mt-xl"
          onClick={() => router.push("/")}
        >
          Back to start
        </Button>
      </div>
    </LearningPage>
  );
}
