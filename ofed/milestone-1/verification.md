# Milestone 1 — Verification, Smoke Tests & Manual Checklist

> **Execution Date:** 2026-12-19  
> **Scope:** Non-destructive TypeScript, ESLint, Next.js production build, engine unit/smoke checks, and static SQL structural validation executed directly in the workspace.

---

## 1. Automated Verification Results (Observed Outputs)

### Check 1: TypeScript Type Check (`npx tsc --noEmit`)
- **Status:** PASS (Exit Code `0`)
- **Command & Output:**
```text
npx tsc --noEmit
TSC_EXIT:0
```

### Check 2: ESLint Code Quality (`npm run lint`)
- **Status:** PASS (Exit Code `0`)
- **Command & Output:**
```text
> next-temp@0.1.0 lint
> eslint
LINT_EXIT:0
```

### Check 3: Next.js Production Build (`npm run build`)
- **Status:** PASS (Exit Code `0`)
- **Command & Output:**
```text
> next-temp@0.1.0 build
> next build

▲ Next.js 16.3.0 (Turbopack)
- Environments: .env.local, .env
✓ Running next.config.ts took 156ms

  Creating an optimized production build ...
✓ Compiled successfully in 10.5s
  Running TypeScript ...
  Finished TypeScript in 5.0s ...
  Collecting page data using 7 workers ...
  Generating static pages using 7 workers (0/39) ...
  Generating static pages using 7 workers (9/39)
  Generating static pages using 7 workers (19/39)
  Generating static pages using 7 workers (29/39)
✓ Generating static pages using 7 workers (39/39) in 1506ms
  Finalizing page optimization ...
```
- **Routes Built:** 39 App Router routes including `/`, `/onboarding`, `/student`, `/student/exams/discover`, `/student/exams/[slug]`, `/student/mock-test`, `/student/pyqs`, `/student/roadmaps`, `/student/ai`, `/student/simulator`, `/coordinator/*`, `/admin`, `/api/v1/ai/chat`, `/api/v1/report`, and `/api/test-matching`.

### Check 4: Verification, Matchmaking & Eligibility Engine Smoke Tests (`npx jiti`)
- **Status:** PASS (Exit Code `0`)
- **Command 4A (`npx jiti scripts/test_engines.ts`):**
```text
--- Running Verification Engine Tests ---
Source Priority: Unknown Source
Status: Verified
[SYSTEM WARNING]: Deadline has already passed but data may still be presented as current.

--- Running Matchmaking Engine Tests ---

All tests completed successfully!
ENGINES_EXIT:0
```
- **Command 4B (`npx jiti scripts/test_eligibility.ts`):**
```text
--- SUMMARY ---
┌─────────┬─────────────────────────────┬──────┬──────┬─────────┬─────┐
│ (index) │ profile                     │ high │ good │ explore │ not │
├─────────┼─────────────────────────────┼──────┼──────┼─────────┼─────┤
│ 0       │ 'Class 10 Student'          │ 0    │ 0    │ 0       │ 6   │
│ 1       │ 'Class 12 Science Student'  │ 0    │ 1    │ 5       │ 0   │
│ 2       │ 'Class 12 Commerce Student' │ 0    │ 1    │ 5       │ 0   │
│ 3       │ 'Class 12 Arts Student'     │ 0    │ 0    │ 6       │ 0   │
│ 4       │ 'Diploma Student (CE)'      │ 0    │ 1    │ 5       │ 0   │
│ 5       │ 'ITI Student (Electrical)'  │ 0    │ 0    │ 6       │ 0   │
│ 6       │ 'B.Tech CSE'                │ 0    │ 0    │ 6       │ 0   │
│ 7       │ 'B.Tech Mechanical'         │ 0    │ 1    │ 5       │ 0   │
│ 8       │ 'B.A. Graduate'             │ 0    │ 2    │ 4       │ 0   │
│ 9       │ 'M.Tech CSE'                │ 0    │ 1    │ 5       │ 0   │
└─────────┴─────────────────────────────┴──────┴──────┴─────────┴─────┘
ELIG_EXIT:0
```
- **Honest Observation from Output:** `test_engines.ts` assertions all pass. In `test_eligibility.ts`, `Class 10 Student` is strictly marked `not eligible` across all 6 graduate/18+ exams, while profiles like `Class 12 Science Student` and `Diploma Student (CE)` score `explore` (45%) rather than `not` on graduate exams because `lib/eligibility.ts` returns `POSSIBLE_MATCH` when category matches and degree metadata in `examsData.ts` falls back gently. Tightening strict degree-gate exclusion rules is logged as a Week 3 refinement task.

### Check 5: Static SQL Structural Check (Parentheses Balance & Policy/Table Count)
- **Status:** PASS (Exit Code `0`)
- **Output:**
```text
docs/milestone-1/schema.sql parens_ok= True tables= 16 policies= 17
supabase/migrations/101_milestone1_core_and_ai_prep.sql parens_ok= True tables= 4 policies= 10
supabase/seed_synthetic.sql parens_ok= True tables= 0 policies= 0
```
- **Note:** Live execution against the remote Supabase SQL Engine was **not** run from this terminal (requires manual execution in Supabase SQL Editor or authenticated CLI).

---

## 2. Screenshot Capture Checklist (Manual Before Submission)

Attach 4–6 clean screenshots (ensure no `.env` keys, tokens, or real classmates' emails/phone numbers are visible):

- [ ] **Screenshot 1 — Supabase Table Editor:** Show created tables (`exams`, `exam_eligibility`, `exam_milestones`, `student_profiles`, `mock_test_attempts`, `ai_chat_sessions`) with synthetic rows visible (`demo_student_01@example.com` / `DEMO_GATE_CS`).
- [ ] **Screenshot 2 — Supabase RLS Policies Panel:** Show Row-Level Security **Enabled** badges and `auth.uid() = user_id` policies on user-owned tables (`student_profiles`, `user_bookmarks`, `mock_test_attempts`, `ai_chat_sessions`).
- [ ] **Screenshot 3 — Rendered Mermaid ER Diagram:** Screenshot the rendered ERD from `docs/milestone-1/database-design.md` (in VS Code Markdown Preview or GitHub).
- [ ] **Screenshot 4 — Running App Exam Discovery / Onboarding View:** Capture `/student/exams/discover` (or `/onboarding`) running on `localhost:3000` or the deployed Vercel URL in Guest/Demo mode.
- [ ] **Screenshot 5 — AI Advisor or CBT / PYQ View:** Capture `/student/ai` or `/student/mock-test` showing interactive features working.
- [ ] **Screenshot 6 — Terminal Build & Verification Pass:** Capture `npx tsc --noEmit`, `npm run lint`, and `npm run build` exiting with `0`.

---

## 3. Ready 2-Minute Tester Feedback Template

> *Note: No external human user test has been recorded in this repository yet. Ask 1 consented peer/reviewer to test Guest Demo mode for 2 minutes and fill this form before submitting.*

```markdown
### External User Smoke Test Log
- **Tester Identifier:** Tester A (consented)
- **Date & Environment:** [YYYY-MM-DD] | [Browser / Device] | [URL tested]
- **Flow Tested:** Sign-In (Guest Demo) -> Discover Exams -> Exam Detail / Mock Test -> AI Advisor

1. **Clarity of Exam Discovery & Eligibility Reasons (1–5):** [ / 5 ]
   - Note: [Did the match score & reason clearly explain why an exam matched or didn't?]
2. **Onboarding / Navigation Ease:**
   - Note: [Was anything confusing or hard to find in the sidebar/tabs?]
3. **AI / Mock Test / PYQ Experience:**
   - Note: [Did the response/UI load cleanly without errors or delays?]
4. **Top 1 Bug or Improvement Requested:**
   - Note: [Paste exact feedback here]
```
