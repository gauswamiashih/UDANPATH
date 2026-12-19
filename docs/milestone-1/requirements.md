# Milestone 1 — Software Requirements Specification (SRS): UdanPath

> **Project:** UdanPath — AI-Powered Competitive Exam Discovery and Preparation Assistant  
> **Build Stage:** Week 2 (Research, Requirements & Database Setup)  
> **Stack Verified in Repo:** Next.js 16.3.0 (App Router + Turbopack), React 19, TypeScript 5, Tailwind CSS v4, Supabase (PostgreSQL + Auth + RLS), Google Gemini AI (`@google/generative-ai`), Optional FastAPI Gateway (`backend/`)

---

## 1. MVP Scope Definition (Build Weeks 2–4)

### In-Scope (MVP)
- **Authentication & Role-Based Portals:** Email/password, Google OAuth, and 1-click Demo Guest/Coordinator evaluation modes with Next.js proxy route protection (`proxy.ts`) across Student (`/student`), Coordinator (`/coordinator`), and Admin (`/admin`) roles.
- **Multi-Step Student Onboarding & Profile Management:** Collection of DOB, gender, reservation category, state, education level, degree, branch, percentage/CGPA, subject combo (`PCM`/`PCB`/`PCMB`), study hours, and career goals (`app/onboarding/page.tsx`, `app/(portal)/student/profile/page.tsx`).
- **Deterministic Eligibility & Matchmaking Engine:** Real-time evaluation of age limits, category relaxations, degree/branch fit, and percentage thresholds producing a 0–100% match score and transparent reason (`lib/eligibility.ts`, `lib/eligibilityEngine.ts`).
- **Exam Discovery Catalog & Detail Views:** Searchable, multi-filter exam catalog with overview, eligibility check, interactive syllabus checklist, official dates, PYQ resources, and bookmarks (`app/(portal)/student/exams/discover/page.tsx`, `app/(portal)/student/exams/[slug]/page.tsx`).
- **What-If Scenario Simulator:** Instant recalculation of eligible exams under hypothetical academic/budget/stream changes (`app/(portal)/student/simulator/page.tsx`, `lib/matchmakingEngine.ts`).
- **AI Career Counselor (Gemini Streaming + Guardrails):** Profile-aware streaming chat (`app/api/v1/ai/chat/route.ts` & `app/(portal)/student/ai/page.tsx`) with specialist personas and local offline fallback.
- **Preparation Roadmaps, Study Timetable, CBT Mock Test & PYQ Vault:** Tier-based roadmaps (`/student/roadmaps`), Google Calendar/`.ics` timetable sync (`/student`), TCS iON/NTA-style CBT simulator (`/student/mock-test`), and interactive PYQ Vault (`/student/pyqs`).
- **Exam Coordinator Suite & Data Verification:** Coordinator portal (`/coordinator/*`) for managing master exam schedules, eligibility rules, syllabi, PYQs, and courses, plus user error reporting (`app/api/v1/report/route.ts`).

### Out-of-Scope (Post-MVP / Future Releases)
- Live automated payment gateway integration for paid coaching enrollment.
- Automated headless web-scraping cron in serverless production (currently scaffolded in `backend/app/adapters/` & `03_live_exam_data.sql` for future scheduled workers).
- Native iOS/Android App Store binaries (PWA manifest and touch icons are included instead).
- Real-time multi-user live peer study rooms or video conferencing.
- Full-text vector PDF RAG upload inside the Next.js frontend (planned for later phases).

---

## 2. Functional Requirements (FR)

| ID | Requirement Title | Description | Mapped Repo Implementation |
| :--- | :--- | :--- | :--- |
| **FR-1** | **Authentication & Role Routing** | Users can sign up, sign in, reset passwords, or launch 1-click Demo Guest/Coordinator evaluation modes. The system resolves roles (`student`, `exam_coordinator`, `admin`) and guards portal routes. | `app/auth/*`, `proxy.ts`, `lib/authUtils.ts` |
| **FR-2** | **Guided Student Onboarding** | New students complete a multi-step wizard capturing demographics, reservation category, education level, degree, branch, academic marks, interests, and study preferences, persisted to Supabase + `localStorage` fallback. | `app/onboarding/page.tsx`, `lib/serverDbService.ts`, `lib/masterDataFallback.ts` |
| **FR-3** | **Multi-Criteria Eligibility Scoring** | The system evaluates DOB-derived age + category relaxation (`OBC +3`, `SC/ST +5`, `PwD +10`), minimum percentage/CGPA, degree/branch compatibility, and outputs a match level (`EXACT_MATCH` to `NOT_ELIGIBLE`) and human-readable reason. | `lib/eligibility.ts`, `lib/eligibilityEngine.ts`, `app/api/test-matching/route.ts` |
| **FR-4** | **Exam Discovery, Filtering & Bookmarks** | Students can search and filter exams by domain, education level, category, state, branch, and status, inspect full exam details, and bookmark/unbookmark target exams with synced notifications. | `app/(portal)/student/exams/discover/page.tsx`, `app/(portal)/student/exams/[slug]/page.tsx`, `app/(portal)/student/saved/page.tsx` |
| **FR-5** | **Adaptive Roadmaps & Progress Tracking** | Based on student CGPA/academic tier (`Tier 1`, `Tier 2`, `Tier 3`), the system displays phased preparation milestones and persists task completion checkboxes. | `app/(portal)/student/roadmaps/page.tsx`, `lib/dbService.ts` |
| **FR-6** | **Daily Study Timetable & Calendar Sync** | Generates daily study time-blocks and supports 1-click Google Calendar recurring event URLs and RFC 5545 `.ics` file export. | `app/(portal)/student/page.tsx` |
| **FR-7** | **CBT Mock Test & PYQ Vault** | Provides a timed computer-based test interface with question status palette, negative marking scorecard, and a year-wise PYQ practice vault with AI concept hints and explanations. | `app/(portal)/student/mock-test/page.tsx`, `app/(portal)/student/pyqs/page.tsx` |
| **FR-8** | **Profile-Aware AI Career Counselor** | Streams personalized exam/career answers via Google Gemini with specialist agent personas (`general`, `gate`, `upsc`, `banking`) and explicit source/confidence verification formatting. | `app/api/v1/ai/chat/route.ts`, `app/(portal)/student/ai/page.tsx` |
| **FR-9** | **What-If Simulator & ATS Bio Scanner** | Lets students test hypothetical scenarios ("Fail JEE", "Budget is Low") and scan plain-text resumes/bios against target role keywords. | `app/(portal)/student/simulator/page.tsx`, `app/(portal)/student/profile/page.tsx` |
| **FR-10** | **Coordinator Management & Error Reporting** | Allows Exam Coordinators to update schedules, syllabi, PYQs, courses, and eligibility rules, and lets users report inaccurate exam data. | `app/(coordinator)/coordinator/*`, `app/api/v1/report/route.ts` |

---

## 3. Non-Functional Requirements (NFR)

| Category | ID | Requirement | Target / Implementation Detail |
| :--- | :--- | :--- | :--- |
| **Performance** | **NFR-1** | Fast initial page rendering and resilient offline fallback | Static pre-rendering via Next.js 16 Turbopack; edge cache headers in `next.config.ts`; deterministic fallback datasets (`masterDataFallback.ts`, `examsData.ts`) prevent blocking when DB is paused/offline. |
| **Security & Privacy** | **NFR-2** | Strict row-level isolation for user data | Supabase Row-Level Security (`RLS`) enabled on all user tables (`student_profiles`, `user_education`, `user_bookmarks`, `user_notifications`, `mock_test_attempts`, `ai_chat_sessions`) enforcing `auth.uid() = user_id`. No PII or secrets exposed in client bundles. |
| **AI Safety & Accuracy** | **NFR-3** | Anti-hallucination guardrails on dates & eligibility | AI system prompt enforces `Verify -> Reason -> Answer -> Confidence` workflow, prohibits inventing exams/colleges, and instructs users to verify official notifications (`app/api/v1/ai/chat/route.ts`). |
| **Responsiveness & UX** | **NFR-4** | Mobile & desktop compatibility + Multi-theme support | Responsive Tailwind CSS v4 grid layouts, mobile navigation drawer, theme switcher (`Light`, `Dark`, and custom palettes), and PWA `site.webmanifest`. |
| **Reliability** | **NFR-5** | Graceful degradation under external API timeout | `proxy.ts` enforces a 3-second auth timeout guard; `/student/ai` provides a local fallback generator if `GEMINI_API_KEY` is missing or rate-limited. |
| **Accessibility** | **NFR-6** | Readable contrast & semantic controls | Semantic HTML landmarks, ARIA labels on icon buttons, keyboard-accessible modals and test option buttons. |

---

## 4. User Stories & Acceptance Criteria

1. **US-1 (Exam Discovery & Eligibility):** *As a B.Tech student, I want to see which national exams I am eligible for with percentage match scores so I don't waste time reading irrelevant notifications.*
   - **Acceptance Criteria:** After completing onboarding with degree, branch, DOB, and category, `/student/exams/discover` renders exams sorted by match score (`0–100%`), displays status badges (`Eligible`, `Criteria Check`, `Not Eligible`), and prints the specific reason for each match/rejection.
2. **US-2 (Bookmarks & Notifications):** *As an aspirant, I want to save my target exams and receive alerts when deadlines approach.*
   - **Acceptance Criteria:** Clicking the bookmark toggle on an exam card persists the selection (to `user_bookmarks` when authenticated or `localStorage` in demo mode), triggers a notification entry, and reflects immediately on `/student/saved` and `/student/notifications`.
3. **US-3 (Roadmap & CBT Practice):** *As a candidate preparing for GATE/UPSC, I want a structured phase-by-phase roadmap and timed CBT practice tests so I can track readiness and reduce negative marking.*
   - **Acceptance Criteria:** `/student/roadmaps` loads phase checklists calibrated by academic tier and persists checked items; `/student/mock-test` runs a countdown timer, updates the question status palette, and computes scaled score + negative deductions on submission.
4. **US-4 (AI Advisor with Verification Disclaimer):** *As an aspirant asking about cutoffs or dates, I want profile-tailored AI guidance that clearly tells me when official notification verification is required.*
   - **Acceptance Criteria:** Submitting a query in `/student/ai` sends `user_profile` context to `/api/v1/ai/chat`, streams a structured answer (or local fallback if key absent), and explicitly marks confidence and verification disclaimers.
5. **US-5 (Coordinator Catalog Updates):** *As an exam coordinator, I want to update exam dates, syllabi, and PYQ links through a dedicated dashboard so student views stay up to date.*
   - **Acceptance Criteria:** Signing in as Coordinator grants access to `/coordinator/*` and `/exam-coordinator` while blocking student demo users from admin/coordinator routes via `proxy.ts`.

---

## 5. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Client Browser (Next.js 16 + React 19 + Tailwind CSS v4)"]
        UI["Public & Auth UI<br/>(/, /auth/*, /onboarding)"]
        StudentPortal["Student Portal<br/>(/student, /discover, /roadmaps,<br/>/mock-test, /pyqs, /ai, /simulator)"]
        CoordPortal["Coordinator & Admin Portals<br/>(/coordinator/*, /admin)"]
        LocalFallback["Resilient Client Fallback<br/>(localStorage + examsData.ts + masterDataFallback.ts)"]
    end

    subgraph Edge["Next.js Server / App Router Layer"]
        Proxy["Auth & RBAC Middleware<br/>(proxy.ts)"]
        APIChat["POST /api/v1/ai/chat<br/>(Streaming Gemini Route)"]
        APIReport["POST /api/v1/report<br/>(Data Correction Reports)"]
        APIMatch["GET /api/test-matching<br/>(Eligibility Engine Smoke API)"]
        ServerActions["Server DB Service<br/>(lib/serverDbService.ts)"]
    end

    subgraph DataAI["External Cloud Services"]
        SupaAuth["Supabase Auth<br/>(Email/Pass + Google OAuth)"]
        SupaPG["Supabase PostgreSQL + RLS<br/>(Profiles, Exams, Milestones,<br/>Mocks, AI Sessions, Bookmarks)"]
        Gemini["Google Gemini AI<br/>(@google/generative-ai)"]
        FastAPI["Optional FastAPI Backend<br/>(backend/app/main.py — Scrapers & Scheduler)"]
    end

    UI --> Proxy
    StudentPortal --> Proxy
    CoordPortal --> Proxy
    StudentPortal <--> LocalFallback

    Proxy <--> SupaAuth
    StudentPortal --> APIChat --> Gemini
    StudentPortal --> APIReport --> SupaPG
    StudentPortal --> ServerActions --> SupaPG
    CoordPortal --> ServerActions
    FastAPI --> SupaPG
    FastAPI --> Gemini
```
