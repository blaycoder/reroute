# ReRoute demonstration and release review

## Two-minute walkthrough

Open [the local comparison](http://127.0.0.1:3100/demo) in two tabs. The sample learners are fictional. The figures below come from the scripted test.

1. **Show the shared baseline.** “Ada and Tobi both got seven out of twelve. They chose the same answers, spent 35 seconds per question and got one of three Algebra questions right. What changes if one student is sure of every answer and the other is unsure?”
2. **Open Ada in the first tab.** High confidence produces a calibration gap of −42 percentage points. Choose **Fix this first**. The misconception check asks her to predict the next move and compare it with the example.
3. **Open Tobi in the other tab.** Low confidence produces a gap of +58 points. Choose **Fix this first**. The foundational lesson starts with a single rule. The worked example is shared so students can compare the coaching around it.
4. **Teach one skill.** For the guided example, distribute −3 across both terms of the bracket. Type `-3x+12` and check the answer. Point out that practice unlocks after the guided attempt.
5. **Show progress.** In the local authored Algebra set, the practice choices are C, A, D. The two reassessment choices are B, C. With those five correct answers, mastery moves from 1/3 to 6/8. The result measures cumulative topic accuracy. It does not estimate a JAMB score. Continue to Simultaneous Equations.
6. **Close.** “ReRoute uses mistakes, pace and confidence to choose what to practise. The server grades every answer. AI can adapt the teaching, and lessons still work during an outage.”

The comparison page shows starting values. Completing a lesson updates that learner's fingerprint. Restart the local demo to reset both learners. For an independent run, use **Try the diagnostic yourself**.

## Reproduce on a clean checkout

Use a separate terminal for each long-running server. Stop any development server using the same `.next` directory before rebuilding. Run these commands from the project root with a supported Node installation and npm.

```powershell
npm.cmd ci
npm.cmd ci --prefix scripts/demo
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd run demo
```

Once the demo prints its ready URL, run `npm.cmd run test:journey` from a second terminal. Set `BROWSER_PATH` to the Chrome or Edge executable if it is outside the checked Windows paths. The browser test uses a fresh context and creates one new synthetic learner. It expects the two comparison students to be in their initial state.

The demo starts a production Next.js process on 127.0.0.1:3100 and an in-memory PostgreSQL-compatible PGlite server on 127.0.0.1:57190. Keep both ports free. Its database URL and provider credentials are overridden in the demo process. It derives tables from Prisma column metadata, seeds the 40 questions and calls the real application routes to create two learners. The demo does not rehearse all constraints, roles or migrations of hosted PostgreSQL. Restarting discards its data. The comparison route exists only in this local launcher. Do not publish the launcher or the test answer key as a public application.

## Requirements review

Compared against Approved Team 7 Individual Workpacks, Architecture Document and USAC. The product owner retained a 12-question diagnostic. This remains a deviation from the original 25–30 requirement.

| Story | Evidence and remaining limits |
| --- | --- |
| US-1 Onboarding | Score validation, student creation and diagnostic start exercised in the browser. |
| US-2 Diagnostic | Twelve questions, three per topic. Requires an answer and confidence. Silent timing, dropped-response retry and reload tested. Only the next adaptive question is returned. |
| US-3 Fingerprint | Overall readiness and learner metrics with accuracy, time and confidence per topic. Per-topic metrics use values instead of three repeated bars. |
| US-4 Recommendation | Deterministic ranking and action selection. A tied error count leaves no dominant error. Pace and confidence then apply. A unique leading error still wins. |
| US-5 Lesson | Explanation, example, guided answer and practice tested. Guided gating was checked in the UI. |
| US-6 Verification | Reassessment, server grading, stored mastery and improvement tested. |
| US-7 Progress | History, comparison and continuation to another topic tested. |
| US-8 AI | Constrained generation with one generated practice variant and two authored items. A prior live Zhipu check passed. Phase 5 exercised the fallback path with providers disabled. OpenAI reported an expired key in Phase 3. |
| US-9 Bank | 40 authored questions, including 12 diagnostic items, seeded in isolation. The app reads its versioned server bank. Remote seed and formal content sign-off remain outstanding. |
| US-10 Grounding | Four topic and concept notes with distractor mappings. Full syllabus coverage and independent educator review remain outstanding. |
| US-11 Demonstration | API-seeded Ada and Tobi and a fresh browser journey verified on the production build. No actual learner data required. |

The stack uses Next.js Route Handlers in place of the proposed separate Express service. Stated confidence is written in telemetry and exposed by an optional generated PostgreSQL column. The baseline and Phase 2 changes have not been deployed to the configured remote database.

## Release checks

- Production build, TypeScript, ESLint and 144 automated tests passed locally. The mobile-width browser test checks both profiles, the confidence gate, a committed answer with a lost response, reload, guidance, grading, history and continuation.
- Before a public launch, verify authorization for student, session and intervention data. Identifiers alone are not proof of learner identity. Review data retention, provider disclosures for minors, rate limits and logging.
- Check an isolated staging database against the baseline, back up the target and review `migrations/phase2.sql`. The explicit `SEED_DATABASE_URL` selects the seed target for `npm.cmd run db:seed`. That command runs the question tests, applies Phase 2 SQL and upserts private question records. Keep the private schema inaccessible to browser roles.
- Configure the pooled database URL and server-only AI credentials in the deployment environment. Rotate or remove the expired OpenAI key. Verify the provider and fallback on staging. Recheck browser recovery and privacy before public deployment.
- For judging, keep the isolated demo available and distinguish the offline fallback from a live provider demonstration.
