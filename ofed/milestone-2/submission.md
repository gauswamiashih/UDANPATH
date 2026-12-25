# Milestone 2 Submission — Build Week 3: Student Profile, Exam Discovery & Eligibility Checker

**Project:** UdanPath — AI-Powered Competitive Exam Discovery and Preparation Assistant  
**Milestone:** Milestone 2 (Build Week 3) — Student Profile, Exam Discovery & Eligibility Checker  
**Organization Folder:** `ofed/milestone-2/`

---

## 1. What I Did for This Milestone

For Build Week 3, I inspected the existing Milestone 1 Next.js 16 / Supabase codebase, preserved all Milestone 1 documentation under `ofed/milestone-1/` and active routes/migrations, and implemented three tightly integrated Milestone 2 modules:

1. **Deterministic Rule-Based Eligibility Engine ([lib/eligibilityChecker.ts](file:///d:/MINOR-PROJECT_84/lib/eligibilityChecker.ts)):**
   - Replaced ambiguous match heuristics with `evaluateDetailedEligibility(exam, profile)` producing a strict 3-state verdict (`Eligible`, `Conditionally Eligible`, or `Not Eligible`).
   - Evaluates four explicit statutory rule checks: **Age & Category Relaxation** (exact DOB age via `calculateExactAge` + `OBC`/`SC`/`ST`/`PwD` offsets), **Education Level & Pursuing Status** (distinguishing `Completed`, `Pursuing (Final Year)`, `Pursuing (Pre-Final)`, and `10th`/`12th`/`Diploma`), **Stream & Marks Threshold** (handling `9.5×` CGPA-to-% conversion and reserved-category mark relaxations), and **Domicile & Region** (`All India` vs State PSC).
   - Computes deterministic **"What-If" / Near-Miss Insights** projecting the exact year a student becomes eligible when blocked only by minimum age or current semester/year (e.g., *"Eligible in 2027"*).
2. **Structured Student Profile Editor & View ([components/StudentProfileEditor.tsx](file:///d:/MINOR-PROJECT_84/components/StudentProfileEditor.tsx), [app/(portal)/student/profile/page.tsx](file:///d:/MINOR-PROJECT_84/app/(portal)/student/profile/page.tsx)):**
   - Added an inline, validated Student Profile Editor capturing synthetic Full Name, Date of Birth (with live exact-age calculation), Highest Education Level & Current Year/Status, Academic Stream, Percentage/CGPA score toggle, Reservation Category, Domicile State, and Target Exam Sectors.
   - Wired instant persistence to `localStorage` and Supabase (`lib/serverDbService.ts` + schema extension `supabase/migrations/102_milestone2_student_profile_and_exams.sql`) with live recalculation of exam eligibility.
3. **Exam Discovery, Seeded Catalog & "Why?" Breakdown Drawer ([app/(portal)/student/exams/discover/page.tsx](file:///d:/MINOR-PROJECT_84/app/(portal)/student/exams/discover/page.tsx), [components/EligibilityWhyDrawer.tsx](file:///d:/MINOR-PROJECT_84/components/EligibilityWhyDrawer.tsx)):**
   - Seeded flagship Indian competitive exams (`UPSC CSE`, `GATE CS`, `GPSC Class 1-2`, `SSC CGL`, `IBPS PO`, `CAT`, `CDS`, `JEE Main`, `NIMCET`, `ISRO ICRB`, `BARC OCES`) in both `lib/examsData.ts` and `102_milestone2_student_profile_and_exams.sql`.
   - Built instant search (by exam name or conducting body), multi-filters (**Sector**, **Education Level**, **National/State**, **Eligibility Status** + **"Show Only Eligible Exams"** toggle), an **Exam Overview Modal** (pattern, syllabus, official portal), and the interactive **"Why?" Breakdown Drawer** showing rule-by-rule pass/conditional/fail checklists and What-If insights.

---

## 2. The Work Itself

- **GitHub Repository:** `[ADD_GITHUB_REPO_URL — e.g., https://github.com/gauswamiashih/UDANPATH]`
- **Live Vercel Deployment:** `[ADD_LIVE_VERCEL_URL — e.g., https://udanpath.vercel.app]`
- **Demo Video / Walkthrough:** `[ADD_LOOM_OR_DRIVE_DEMO_LINK]`
- **Milestone 2 Artifacts in Repo:**
  - `ofed/milestone-2/eligibility-rules.md` — Full documentation of deterministic rules, relaxations, and edge cases
  - `ofed/milestone-2/test-scenarios.md` — 6 synthetic test personas and observed 24/24 verification pass results
  - `scripts/test_milestone2_eligibility.ts` — Automated deterministic assertion suite
  - `supabase/migrations/102_milestone2_student_profile_and_exams.sql` — Profile column extensions & seeded exams
- **Screenshots Attached:**
  - `[Screenshot 1: Student Profile Form with live Age calculation & Target Exam Sectors]`
  - `[Screenshot 2: Exam Discovery page with filters & Eligible / Conditionally Eligible / Not Eligible badges]`
  - `[Screenshot 3: "Why?" Breakdown Drawer showing rule-by-rule checklist & "Eligible in 2027" What-If insight]`
  - `[Screenshot 4: Exam Overview Modal / Detail page with exam pattern, syllabus, and official link]`

---

## 3. What Happened When Someone Tried It

During structured test runs across **6 synthetic student personas** (`Aarav Patel`, `Priya Sharma`, `Rohan Verma`, `Meera Nair`, `Kabir Joshi`, `Ananya Desai` — documented in `ofed/milestone-2/test-scenarios.md`):

- **Edge Case 1 — Final-Year vs. Pre-Final B.Tech Student:** When testing `Aarav Patel` (20 yrs, B.Tech Final Year Pursuing, 8.4 CGPA, Gujarat), the engine accurately flagged **UPSC CSE** as `Not Eligible` (*Age 20 < 21*) with the What-If Insight **"Eligible in 2027"**, **SSC CGL** as `Not Eligible` (requires completed degree by cutoff, **"Eligible in 2027"**), and **GATE CS / GPSC Class 1-2 / CAT / NIMCET** as `Conditionally Eligible` pending final degree proof.
- **Edge Case 2 — Substring Bug Caught in `"Pursuing (Pre-Final)"`:** Running `Ananya Desai` (3rd-year B.Tech) surfaced a real bug where `.includes('final')` matched `"pre-final"`, causing `GATE CS` (which allows 3rd-year students) to show `Conditionally Eligible` instead of `Eligible`, and `UPSC CSE` to project `2028` instead of `2027`. Fixing check ordering (`isPreFinalYear` before `isFinalYear`) and `allowsFinalYear ? 1 : 2` resolved both cases cleanly (`24/24` assertions passing).
- **Edge Case 3 — Category Relaxation & Stream Gates:** `Rohan Verma` (34 yrs, OBC, Commerce) passed **UPSC CSE** (`max 35` with `+3` OBC relaxation) while failing **SSC CGL** and **IBPS PO** (`max 33`), and `Kabir Joshi` (12th PCB, 81%) was blocked from **JEE Main** specifically on the `Science (PCM)` stream rule despite clearing the `75%` marks bar.
- **Peer Feedback Placeholder (Complete before final submit if conducting live peer check):**
  - *Peer Tester:* `[Tester A — synthetic/consented]`
  - *Observation on Profile & "Why?" Drawer:* `[Note whether the rule checklist and What-If year were immediately clear without explanation]`
  - *Top Polish Item Found:* `[Note any UI/UX tweak made after peer walkthrough]`

---

## 4. What I Learnt & What I Will Do Next

### Key Takeaways
1. **Deterministic Rule Engines vs. AI Hallucinations:** Competitive exam eligibility has zero tolerance for probabilistic guessing—separating statutory rules into a pure TypeScript engine (`lib/eligibilityChecker.ts`) with automated `assert` tests guarantees repeatable, explainable verdicts and protects students from false eligibility claims.
2. **Schema Evolution & Backward Compatibility:** Extending `student_profiles` with Milestone 2 columns (`education_status`, `current_year`, `score_type`, `target_sectors`) while retaining a graceful column-fallback in `saveUserProfileAdmin` ensures the app never breaks even if a remote Supabase instance has pending migrations.
3. **UX Clarity Through "Why?" & "What-If":** Showing *why* an exam failed (and *when* it unlocks, e.g., `Eligible in 2027`) turns a discouraging `Not Eligible` badge into an actionable career timeline.

### Prep for Milestone 3 (AI Exam Recommendations & Personalized Study Planner)
- Feed the deterministic `DetailedEligibilityReport` output directly into the Gemini recommendation prompt/ranking pipeline so AI recommendations **only** suggest verified eligible or near-miss exams.
- Connect the student's selected **Target Exam Sectors** and **Syllabus Tree** progress to a dynamic weekly study planner persisted in `user_study_timetables` and `user_study_progress`.
- Wire CBT Mock Test attempt history (`mock_test_attempts`) into personalized weak-topic study blocks.

---

## 5. AI-Use Note

- **AI Tool Used:** Antigravity AI Coding Assistant (Gemini).
- **Tasks Assisted:** Auditing the existing Milestone 1 codebase, scaffolding `lib/eligibilityChecker.ts`, `components/StudentProfileEditor.tsx`, `components/EligibilityWhyDrawer.tsx`, seeding Milestone 2 exam structures in `lib/examsData.ts` and `supabase/migrations/102_milestone2_student_profile_and_exams.sql`, and drafting `ofed/milestone-2/` documentation.
- **What I Manually Verified, Debugged & Changed:**
  - Verified all official eligibility rules (minimum/maximum ages, OBC/SC/ST age relaxations, final-year/pre-final pursuing allowances, and percentage cut-offs for UPSC CSE, GATE, GPSC Class 1-2, SSC CGL, IBPS PO, CAT, CDS, JEE Main, and NIMCET).
  - Caught and fixed the `"Pre-Final"` vs `"Final"` substring bug and near-miss graduation year projection (`2027` vs `2028`) via `scripts/test_milestone2_eligibility.ts`.
  - Removed a legacy guest-name overwrite in `layout.tsx`, `profile/page.tsx`, and `[slug]/page.tsx` so synthetic persona edits persist cleanly, and verified `npx tsc --noEmit`, `npm run lint`, `npm run build` (`39/39` routes), and all test scripts exit `0`.
