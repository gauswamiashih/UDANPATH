# Milestone 1 Submission — Build Week 2: Research, Requirements & Database Setup

**Project Name:** UdanPath — AI-Powered Competitive Exam Discovery and Preparation Assistant  
**GitHub Repository:** `https://github.com/gauswamiashih/UDANPATH.git`  
**Live Deployment URL:** `[VERIFY & CONFIRM: https://udanpath.vercel.app — referenced in README.md; manually confirm deployment status before submission]`

---

## 1. What I Did for This Milestone (40 Marks)

For Build Week 2 (Research, Requirements & Database Setup), I audited the UdanPath codebase, identified missing Week 2 documentation and relational persistence gaps, and formalized the product research, SRS, and PostgreSQL/Supabase schema. I authored a structured competitor analysis and synthetic user persona research doc scoped to 6 flagship Indian competitive exams (`GATE CS`, `UPSC CSE`, `SSC CGL`, `ISRO ICRB`, `BARC OCES`, `IBPS PO`), along with a full Requirements Specification (`FR-1` to `FR-10`, `NFR-1` to `NFR-6`, user stories, and Mermaid system architecture). On the database layer, I consolidated the 16-table reference schema with an exact-matching Mermaid ERD, created incremental migration `101_milestone1_core_and_ai_prep.sql` adding `mock_test_attempts`, `ai_chat_sessions`, `ai_chat_messages`, and `user_study_timetables` with hardened Row-Level Security (RLS), and added `supabase/seed_synthetic.sql` using strictly fictional demo records. Finally, I ran non-destructive TypeScript, ESLint, engine smoke tests, SQL structural checks, and a full Next.js production build (`39/39` routes compiled).

---

## 2. The Work Itself — Links, Artifacts & Screenshot Checklist (30 Marks)

### Repository & Deployment Links
- **Git Repository:** `https://github.com/gauswamiashih/UDANPATH.git` (confirmed via `git remote -v`)
- **Live Vercel URL:** `[ADD / CONFIRM EXACT LIVE URL — README.md references https://udanpath.vercel.app; no vercel.json in repo root]`

### Week 2 Deliverables Created / Verified in Repo
| Deliverable | Repo File Path | Summary |
| :--- | :--- | :--- |
| **Research & Competitor Analysis** | [`docs/milestone-1/research.md`](file:///d:/MINOR-PROJECT_84/docs/milestone-1/research.md) | Problem statement, 4 synthetic personas (`demo_student_01@example.com`, etc.), MVP 6-exam scope, competitor comparison matrix, and notification verification assumptions. |
| **Requirements Specification (SRS)** | [`docs/milestone-1/requirements.md`](file:///d:/MINOR-PROJECT_84/docs/milestone-1/requirements.md) | MVP In/Out-of-Scope, `FR-1`..`FR-10` mapped to actual routes/modules, `NFR-1`..`NFR-6`, 5 user stories with acceptance criteria, and Mermaid architecture diagram. |
| **Consolidated Schema SQL** | [`docs/milestone-1/schema.sql`](file:///d:/MINOR-PROJECT_84/docs/milestone-1/schema.sql) | Clean 16-table PostgreSQL DDL with PKs, FKs, check constraints, 12 indexes, and 17 RLS policies (verified balanced parentheses). |
| **Incremental Week 2 Migration** | [`supabase/migrations/101_milestone1_core_and_ai_prep.sql`](file:///d:/MINOR-PROJECT_84/supabase/migrations/101_milestone1_core_and_ai_prep.sql) | Adds `mock_test_attempts`, `ai_chat_sessions`, `ai_chat_messages`, and `user_study_timetables`; adds missing RLS on `user_*` mapping tables and restricts `exam_milestones` writes to `service_role`. |
| **Database Design & Mermaid ERD** | [`docs/milestone-1/database-design.md`](file:///d:/MINOR-PROJECT_84/docs/milestone-1/database-design.md) | Audits all 14 migrations (`01`..`101`), includes exact-match Mermaid ERD for all 16 reference tables, RLS matrix, and design trade-offs. |
| **Synthetic Demo Seed SQL** | [`supabase/seed_synthetic.sql`](file:///d:/MINOR-PROJECT_84/supabase/seed_synthetic.sql) | Idempotent `ON CONFLICT DO NOTHING` seed with strictly synthetic records (`demo_student_01@example.com`, `DEMO_GATE_CS`, etc.) and zero PII/secrets. |
| **Verification Log & Templates** | [`docs/milestone-1/verification.md`](file:///d:/MINOR-PROJECT_84/docs/milestone-1/verification.md) | Exact outputs of `tsc`, `eslint`, `next build`, `test_engines.ts`, `test_eligibility.ts`, SQL check, plus screenshot checklist and tester template. |

### Automated Verification Summary (Real Workspace Outputs)
- `npx tsc --noEmit` -> **PASS** (`exit 0`)
- `npm run lint` -> **PASS** (`exit 0`)
- `npm run build` -> **PASS** (`exit 0`, Next.js 16.3.0 Turbopack, `39/39` static/dynamic routes compiled)
- `npx jiti scripts/test_engines.ts` -> **PASS** (`exit 0`, all 7 verification & matchmaking engine assertions passed)
- `npx jiti scripts/test_eligibility.ts` -> **PASS** (`exit 0`, 10 synthetic profiles evaluated across 6 exams)
- SQL Structural Validation (Python check on new SQL files) -> **PASS** (`parens_ok=True`, 16 + 4 tables, 17 + 10 RLS policies)

### Screenshots to Attach Manually
1. **Supabase Table Editor** showing migrated tables and synthetic seed rows (no real user emails/secrets).
2. **Supabase RLS Policies View** showing active `auth.uid() = user_id` protection on profile, bookmark, mock test, and AI chat tables.
3. **Rendered Mermaid ER Diagram** from `docs/milestone-1/database-design.md`.
4. **Live App Discovery / Onboarding UI** (`/student/exams/discover` or `/onboarding` in Guest Demo mode).
5. **AI Advisor / CBT Simulator View** (`/student/ai` or `/student/mock-test`).
6. **Terminal Build & Lint Pass** showing `tsc`, `eslint`, and `next build` returning exit code `0`.

---

## 3. What Happened When Someone Tried It

**No external user test recorded yet — automated build/schema checks run instead.**

Automated checks confirmed that all 39 routes compile, TypeScript/ESLint pass with zero errors, and the matchmaking/verification engines (`scripts/test_engines.ts`, `scripts/test_eligibility.ts`) evaluate 10 synthetic student profiles cleanly. Before final faculty submission, ask one consented peer to spend 2 minutes testing the live flow and fill in the template below (copied from `docs/milestone-1/verification.md`):

```markdown
### External User Smoke Test Log (Fill After 2-Min Peer Test)
- **Tester Identifier:** Tester A (consented)
- **Date & Environment:** [YYYY-MM-DD] | [Browser / Device] | [URL tested]
- **Flow Tested:** Sign-In (Guest Demo) -> Discover Exams -> Exam Detail / Mock Test -> AI Advisor

1. **Clarity of Exam Discovery & Eligibility Reasons (1–5):** [ / 5 ]
   - Note: [Paste real observation]
2. **Onboarding / Navigation Ease:**
   - Note: [Paste real observation]
3. **AI / Mock Test / PYQ Experience:**
   - Note: [Paste real observation]
4. **Top 1 Bug or Improvement Requested:**
   - Note: [Paste exact feedback]
```

---

## 4. What I Learnt, and What I Will Do Next (15 Marks)

### Key Technical & Product Learnings (Grounded in Repo Files & Git History)
1. **Resilient Dual-Path Architecture (`lib/dbService.ts` + `lib/masterDataFallback.ts` + `proxy.ts`):** Reviewing `proxy.ts` (3-second Supabase auth timeout guard) and `dbService.ts` showed why fallback datasets are essential when remote Supabase projects pause or lack credentials — keeping onboarding and discovery functional even offline.
2. **Schema Evolution & RLS Discipline (`supabase/migrations/`):** Earlier migrations (`01_dynamic_roadmaps.sql`, `20260811_advanced_profile.sql`) mixed `auth.users(id)` and `public.users(id)` foreign keys, left mapping tables without RLS, and used `USING (true)` on `exam_milestones` writes. Creating `101_milestone1_core_and_ai_prep.sql` reinforced why every user-facing feature (`mock-test`, `ai`, `timetables`) needs explicit RLS ownership and `service_role` gating from Week 2 onward.
3. **Eligibility Strictness Trade-off (`scripts/test_eligibility.ts`):** Running the actual eligibility smoke test revealed that `Class 12 Science Student` and `Diploma Student (CE)` receive `explore` (45%, `POSSIBLE_MATCH`) across graduate exams rather than `NOT_ELIGIBLE` because `lib/eligibility.ts` treats missing/mismatching degree metadata gently when age and category pass.
4. **Iterative Feature Readiness (`git log`):** Recent commits (`812e496`, `1b3292d`, `6162f9d`, `4394edb`, `a648494`) bridged Guest Demo cookie routing, Coordinator PR #2 integration, CBT simulation, PYQ Vault, and AI Chat fallbacks — highlighting the importance of maintaining synchronized database tables as UI modules expand.

### Build Week 3 Roadmap (Next Concrete Steps)
1. **Apply & Verify Migration `101` + `seed_synthetic.sql` in Live Supabase:** Execute both SQL scripts in Supabase SQL Editor and verify RLS policies in the dashboard.
2. **Connect CBT Mock Tests & AI Chat Persistence to Supabase:** Wire `app/(portal)/student/mock-test/page.tsx` and `app/(portal)/student/ai/page.tsx` to persist attempts and chat messages into `mock_test_attempts`, `ai_chat_sessions`, and `ai_chat_messages` when authenticated (keeping `localStorage` fallback for Guest Demo).
3. **Refine Degree-Level Eligibility Strictness:** Update `lib/eligibility.ts` and `lib/examsData.ts` so non-graduate profiles (`Class 12`, `Diploma`, `ITI`) are accurately marked `NOT_ELIGIBLE` on strictly graduate exams (`UPSC CSE`, `SSC CGL`, `IBPS PO`) rather than `explore (45%)`.
4. **Add Automated API & E2E Smoke Tests:** Cover `POST /api/v1/ai/chat`, `POST /api/v1/report`, and `GET /api/test-matching` with automated request/response assertions in CI (`.github/workflows/ci.yml`).

---

## 5. AI-Use Note (15 Marks)

### AI Assistance Disclosure Table
| AI Tool Used | Specific Tasks Assisted | Human Review Status (`[VERIFY & EDIT]`) |
| :--- | :--- | :--- |
| **Antigravity AI Coding Assistant (Gemini)** | Audited repo structure, migrations, API routes, and recent git history; drafted `research.md` and `requirements.md` structure. | `[VERIFY & EDIT]` Reviewed exam scope against `lib/examsData.ts` and verified all synthetic personas contain zero real user data: *[Student to initial/add edits made]* |
| **Antigravity AI Coding Assistant (Gemini)** | Generated `docs/milestone-1/schema.sql`, `supabase/migrations/101_milestone1_core_and_ai_prep.sql`, `supabase/seed_synthetic.sql`, and Mermaid ER/Architecture diagrams in `database-design.md`. | `[VERIFY & EDIT]` Checked table/column alignment and RLS rules; confirm SQL runs cleanly in Supabase SQL Editor: *[Student to record any SQL fixes made]* |
| **Antigravity AI Coding Assistant (Gemini)** | Executed workspace verification commands (`tsc`, `eslint`, `next build`, `jiti` test scripts) and formatted `verification.md` + `SUBMISSION.md` rubric sections. | `[VERIFY & EDIT]` Verified terminal outputs match actual local runs; manually added live URL confirmation, screenshots, and peer test feedback: *[Student to confirm]* |

### What I Personally Checked, Edited, or Rejected
- `[VERIFY & EDIT]` Confirm whether you changed any exam dates, fees, or eligibility assumptions after checking official notifications (`upsc.gov.in`, `ssc.gov.in`, IIT GATE portal).
- `[VERIFY & EDIT]` Log any table columns, RLS policies, or UI features you modified or rejected from the AI draft before final submission.
