# Milestone 2 — Deterministic Eligibility Rules & Edge Cases (`lib/eligibilityChecker.ts`)

> **Engine Module:** [eligibilityChecker.ts](file:///d:/MINOR-PROJECT_84/lib/eligibilityChecker.ts)  
> **UI Breakdown Drawer:** [EligibilityWhyDrawer.tsx](file:///d:/MINOR-PROJECT_84/components/EligibilityWhyDrawer.tsx)  
> **Automated Test Suite:** [test_milestone2_eligibility.ts](file:///d:/MINOR-PROJECT_84/scripts/test_milestone2_eligibility.ts)

---

## 1. Design Philosophy: Deterministic Rules vs. LLM Guessing

Official competitive exam eligibility in India is governed by strict statutory bounds (age on cut-off date, category relaxation, minimum degree/pursuing rules, subject streams, and percentage cut-offs). Relying on an LLM for binary eligibility decisions risks hallucinated age limits or missed category relaxations.

Therefore, Milestone 2 implements a **purely deterministic, rule-based evaluation pipeline** in `evaluateDetailedEligibility(exam, profile, referenceDate)` that returns:
1. A strict 3-state verdict: **`Eligible`**, **`Conditionally Eligible`**, or **`Not Eligible`**.
2. A structured **`rules[]` checklist** (4 explicit rule evaluations) powering the **"Why?" Breakdown Drawer**.
3. A **`nearMiss` What-If Insight** whenever a student is temporarily ineligible due to age or current semester/year.

---

## 2. Rule Evaluation Matrix

### Rule 1: Age & Category Relaxation (`id: "age"`)
- **Exact Age Computation:** `calculateExactAge(dob, referenceDate)` computes completed years using year, month, and day comparison (never naive `currentYear - birthYear`).
- **Category Relaxation Lookup:**
  - `GENERAL` & `EWS`: `+0` years age relaxation (standard upper-age ceiling).
  - `OBC`: `+3` years (or `+5` years on State PSC exams like GPSC Class 1-2 where specified in `exam.age_relaxation`).
  - `SC` / `ST`: `+5` years.
  - `PWD`: `+10` years.
  - Exams with no upper age cap (`maximum_age >= 90`, e.g., GATE CS, CAT, NIMCET) are evaluated against `minimum_age` only.
- **Outputs:**
  - `pass`: `age >= minAge && (maxAge >= 90 || age <= effectiveMaxAge)`.
  - `conditional`: Date of Birth is missing from the student profile.
  - `fail`: `age < minAge` (records exact `ageTooYoungYears = minAge - age`) or `age > effectiveMaxAge`.

### Rule 2: Education Level & Pursuing Status (`id: "education"`)
- **Qualification Hierarchy Rank:**
  - `10th` (`1`) < `12th / ITI` (`2`) < `Diploma` (`2.5`) < `B.Tech/B.E. / Graduation` (`3`) < `Post-Graduation` (`4`) < `PhD` (`5`).
- **Pursuing & Final-Year Handling:**
  - `Completed`: `pass` whenever `studentRank >= requiredRank` (and degree type matches technical exams like GATE).
  - `Pursuing (Pre-Final)` (3rd Year B.Tech): `pass` for exams allowing pre-final candidates (`allowsPreFinalYear: true`, e.g., **GATE CS**); `fail` with `+1 yr` projection for final-year-only exams.
  - `Pursuing (Final Year)`: `conditional` (`Conditionally Eligible`) when `allowsFinalYear: true` (e.g., **UPSC CSE, GPSC Class 1-2, CAT, CDS, NIMCET, JEE Main**), noting provisional admission pending final marksheet; `fail` when a completed degree is strictly mandatory (`allowsFinalYear: false`, e.g., **SSC CGL, IBPS PO**).
  - `Pursuing (Earlier Year)` or below-level qualification (e.g., Class 12 targeting Graduation exam): `fail` with deterministic `yearsToEduEligibility`.

### Rule 3: Stream / Subject & Minimum Percentage (`id: "stream_percentage"`)
- **Stream / Branch Matching:**
  - Exams marked `All Streams` pass automatically.
  - **JEE Main** enforces `Science (PCM)` / `PCMB` (rejects `Science (PCB)` for B.Tech/B.E.).
  - **GATE CS** matches `Engineering/CS`, `Computer Science`, `IT`, `AI & ML`, `Data Science`, or `M.Sc (CS/IT)` / `MCA`.
  - **NIMCET** matches `B.Sc (CS/IT/Maths/Stats)`, `BCA`, or `B.Tech/B.E.`.
- **CGPA-to-Percentage Normalization & Category Cut-offs:**
  - Scores `<= 10` (or `scoreType === "CGPA"`) are transparently converted using the standard `9.5×` multiplier (`8.4 CGPA ≈ 79.8%`) and shown alongside the raw CGPA.
  - Category-relaxed cut-offs are honored via `minPercentageReserved` (e.g., **CAT**: `50%` Gen/OBC/EWS vs `45%` SC/ST; **NIMCET**: `60%` vs `55%` SC/ST; **JEE Main**: `75%` vs `65%` SC/ST).

### Rule 4: Domicile & Regional Scope (`id: "domicile"`)
- **National Exams (`All India`):** `pass` for all Indian states.
- **State PSC (`GPSC Class 1-2` — Gujarat):** `pass` for `Gujarat` domicile; `conditional` for non-Gujarat candidates noting that State reservation requires Gujarat domicile and regional language proficiency may apply.

---

## 3. What-If / Near-Miss Insight Rules

When `verdict === "Not Eligible"` **exclusively** due to `age` (too young) and/or `education` (not yet at required year/level), the engine computes:

$$\text{projectedEligibleYear} = \text{currentYear} + \max(\text{ageTooYoungYears},\ \text{yearsToEduEligibility})$$

Example outputs surfaced in the UI:
- *20-year-old B.Tech Final Year student on UPSC CSE (min age 21):* **"Eligible in 2027"** (*"Once you turn 21 (around 2027), you will satisfy all criteria for UPSC CSE."*).
- *Class 12 Science student on GATE CS / UPSC CSE:* **"Eligible in 2029"** (*"Once you reach final year of B.Tech/Graduation (around 2029)..."*).
- *21-year-old 3rd-year B.Tech student on CAT:* **"Eligible in 2027"** (*"Once you reach final year of Graduation..."*).
