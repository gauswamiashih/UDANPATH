# Milestone 1 — Research & Competitor Analysis: UdanPath

> **Project:** UdanPath — AI-Powered Competitive Exam Discovery and Preparation Assistant  
> **Build Stage:** Week 2 (Research, Requirements & Database Setup)  
> **Data Privacy Notice:** All user personas and sample profiles in this document are strictly synthetic and fictional.

---

## 1. Problem Statement

Millions of Indian students across Class 10, Class 12, undergraduate engineering/science/commerce programs, and graduate tracks struggle to discover and prepare for competitive examinations effectively. The problem spans four core friction points:

1. **Scattered & Unstructured Official Information:** Exam eligibility rules, age ceilings, category relaxations (`GENERAL`, `OBC`, `SC`, `ST`, `EWS`, `PwD`), and fee deadlines are buried inside 40–100 page PDF notifications spread across dozens of independent portals (`upsc.gov.in`, `ssc.gov.in`, IIT GATE portals, `ibps.in`, `isro.gov.in`).
2. **Eligibility Ambiguity & Missed Opportunities:** Students frequently miss high-fit exams (such as ISRO ICRB or BARC OCES alongside GATE CS, or SSC CGL alongside Banking PO) because they cannot easily cross-check their degree, branch, aggregate percentage/CGPA, and DOB-based age relaxation across multiple notifications simultaneously.
3. **One-Size-Fits-All Preparation Plans:** Existing aggregators provide static news links without translating a student's academic standing (e.g., CGPA tier, daily study hours, weak subjects) into a phased preparation roadmap, daily study timetable, or interactive practice environment.
4. **AI Hallucination Risk in Career Guidance:** Generic AI chatbots frequently hallucinate exam dates, application fees, or relaxed age limits without citing official notifications or flagging confidence levels.

**UdanPath's Core Thesis:** Combine a deterministic, rule-based **Multi-Criteria Eligibility & Matchmaking Engine** with a **Verification-Aware AI Advisor (Google Gemini)**, **Adaptive Preparation Roadmaps**, **CBT Mock Simulation**, and a **Year-Wise PYQ Vault** inside a single full-stack platform.

---

## 2. Target User Personas (Synthetic)

All personas below are fictional representations created for product scoping and UX validation:

| Persona ID | Synthetic Identity | Academic Background | Goal & Pain Points | How UdanPath Helps |
| :--- | :--- | :--- | :--- | :--- |
| **Persona A** | **Demo Student 01** (`demo_student_01@example.com`), Age 21 | B.Tech Computer Engineering (CGPA 8.4, GENERAL, Maharashtra) | Wants PSU / M.Tech / Govt R&D jobs; confused whether to target GATE CS, ISRO ICRB, BARC OCES, or also keep SSC CGL as backup; needs a structured 6-month plan & CBT practice. | Eligibility engine ranks GATE CS (95%+), ISRO ICRB, and BARC OCES; generates Tier 1 roadmap, Google Calendar study slots, CBT mock tests, and PYQ vault drills. |
| **Persona B** | **Demo Student 02** (`demo_student_02@example.com`), Age 17 | Class 12 Science (PCM, 82%, OBC-NCL, Gujarat) | Confused about stream eligibility across engineering, defence, and central university entrances; worries about 75% board cutoffs and alternative backup plans. | Strict eligibility evaluator checks `scienceCombo` (PCM) and Class 12 marks; What-If Simulator models backup plans (e.g., "Score 85% in Boards" or "Fail JEE"). |
| **Persona C** | **Demo Student 03** (`demo_student_03@example.com`), Age 24 | B.Sc / Any Graduate (68%, SC Category, Uttar Pradesh) | Preparing for UPSC CSE and SSC CGL / IBPS PO; needs accurate SC category age relaxation (+5 years) verification and static GS/quant practice. | Computes category age relaxations automatically, displays UPSC CSE / SSC CGL / IBPS PO eligibility status, and provides Prelims/Tier-1 PYQs with AI concept hints. |
| **Persona D** | **Demo Coordinator 01** (`demo_coordinator_01@example.com`) | Academic Exam Coordinator / Curator | Needs a clean portal to publish verified exam dates, syllabus units, curated courses, eligibility criteria, and official PYQ PDFs without editing code. | Coordinator Suite (`/coordinator`) updates exam schedules, syllabus nodes, and resources reactively and triggers alerts for students. |

---

## 3. Target Exams Scope for MVP (Build Weeks 2–4)

The MVP is scoped to **6 flagship national competitive examinations** configured in `lib/examsData.ts`, complemented by eligibility rule support for Class 10/12 streams in `lib/eligibilityEngine.ts`:

| Code | Exam Name | Conducting Body | Target Domain | Core App Coverage |
| :--- | :--- | :--- | :--- | :--- |
| `GATE_CS` | GATE Computer Science & IT | IITs (IISc / IIT Roorkee / IITK cycle) | Engineering PG, PSU & R&D | Discovery, Eligibility, Deep Ecosystem SQL seed (`06_seed_gate_data.sql`), Roadmap, CBT Mock Test, PYQ Vault |
| `UPSC_CSE` | UPSC Civil Services Examination | UPSC | Civil Services (IAS/IPS/IFS) | Discovery, Eligibility (attempts & age relaxation), Milestone seed (`01_dynamic_roadmaps.sql`), CBT Mock Test, PYQ Vault |
| `SSC_CGL` | SSC Combined Graduate Level | Staff Selection Commission (SSC) | Central Govt Group B & C | Discovery, Eligibility, CBT Mock Test, PYQ Vault |
| `ISRO_ICRB` | ISRO Scientist/Engineer 'SC' | ISRO Centralized Recruitment Board | Space R&D / Engineering | Discovery, Eligibility (CGPA/Percentage & Branch check), Past Papers & Coaching links |
| `BARC_OCES` | BARC Scientific Officer (OCES/DGFS) | Bhabha Atomic Research Centre (DAE) | Nuclear R&D / Engineering | Discovery, Eligibility (Age & Branch), Past Papers & Coaching links |
| `IBPS_PO` | IBPS Probationary Officer (CRP) | Institute of Banking Personnel Selection | Public Sector Banking | Discovery, Eligibility, AI Banking Coach persona, Past Papers |

*Additional School/Eligibility Rules (`lib/eligibilityEngine.ts`):* Logic hooks for JEE/BITSAT (PCM check), NEET (PCB check), and CUET (Class 12 general pass-out) are implemented in the strict eligibility evaluator for school-level onboarding testing.

---

## 4. Competitive & Existing Alternatives Analysis

| Platform / Alternative | Strengths (Pros) | Key Gaps & Limitations | How UdanPath Differentiates |
| :--- | :--- | :--- | :--- |
| **Official Exam Portals** (`upsc.gov.in`, `ssc.gov.in`, IIT GATE sites) | 100% authoritative primary source for notices, dates, and official PDFs. | Fragmented across dozens of portals; dense 50+ page PDFs; zero cross-exam matching or preparation roadmap tools. | Aggregates eligibility & structured timelines into one dashboard while explicitly linking back to official portals and marking `verification_status`. |
| **Sarkari Result / FreeJobAlert** | Fast updates on government vacancy releases and admit card links. | Cluttered ad-heavy UI; no personalized degree/branch/age filtering; no syllabus tracking, mock tests, or AI guidance. | Clean, dark/light-themed SaaS workspace with deterministic 0–100% eligibility match scoring based on exact student profile credentials. |
| **Shiksha / Careers360** | Broad college/exam directory with reviews and articles. | Generic editorial content; weak reservation-category relaxation computation; no unified prep tracker or CBT practice. | Personalized "What-If Simulator", interactive syllabus unit checkboxes, and profile-calibrated AI advisor. |
| **Testbook / Unacademy / PW** | Rich paid video courses and large test-series libraries. | Course-selling first; does not help students discover cross-domain eligibility (e.g., GATE + ISRO + BARC) or aggregate free official PYQs neutrally. | Exam-neutral discovery & eligibility matchmaking first, paired with curated free/paid resource comparison, built-in CBT simulator, and interactive PYQ Vault. |
| **Generic LLMs (ChatGPT / Gemini Web)** | Natural conversational explanations on study topics. | Lacks structured student profile memory, date verification guardrails, and interactive syllabus/timetable/bookmark persistence. | Injects user profile context + strict `Verify -> Reason -> Answer -> Confidence` prompt rules backed by structured PostgreSQL tables. |

---

## 5. Assumptions & Items Requiring Manual Verification

Before academic evaluation or public release, the following assumptions in the seeded dataset must be **manually cross-checked against current-year official notifications**:

1. **Application Window & Exam Dates:** Dates configured in `lib/examsData.ts`, `lib/coordinatorService.ts`, and SQL seeds reflect 2025–2026 academic cycle placeholders/snapshots and must be verified against the active official gazette before students rely on them.
2. **Age Ceilings & Category Relaxations:** Standard central government relaxations (`OBC: +3 yrs`, `SC/ST: +5 yrs`, `PwD: +10 yrs`) are modeled, but post-specific exceptions (e.g., ISRO age limits or UPSC attempt caps) must be verified per recruitment cycle.
3. **Application Fees & Pay Scales:** Fee figures and 7th CPC pay levels are reference estimates and must carry `"Verify latest official notification"` disclaimers (already enforced in UI & AI system prompt).
4. **External Coaching Prices & Official Paper Links:** Curated batch fees (`lib/examsData.ts`) and sample archive URLs should be verified for link availability and current pricing.
