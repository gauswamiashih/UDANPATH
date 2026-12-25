# Milestone 2 — Synthetic Test Personas & Verification Results

> **Privacy Notice:** All test personas below (`Aarav Patel`, `Priya Sharma`, `Rohan Verma`, `Meera Nair`, `Kabir Joshi`, `Ananya Desai`) are 100% fictional/synthetic records created solely for deterministic eligibility verification.  
> **Test Suite:** [test_milestone2_eligibility.ts](file:///d:/MINOR-PROJECT_84/scripts/test_milestone2_eligibility.ts)  
> **Reference Evaluation Date:** `2026-12-25`

---

## 1. Synthetic Personas Tested

| Persona (Synthetic) | Age / DOB | Education & Status | Stream & Score | Category | Domicile | Edge Case Covered |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Aarav Patel** | 20 yrs (`2006-05-10`) | B.Tech/B.E. — Pursuing (Final Year) | Engineering/CS • `8.4 CGPA` (~79.8%) | `GENERAL` | Gujarat | Final-year conditional allowance + 1-year age near-miss on UPSC (`minAge 21`) |
| **Priya Sharma** | 22 yrs (`2004-04-12`) | 12th — Completed | Science (PCM) • `84%` | `GENERAL` | Maharashtra | School-level eligibility for JEE Main (`75%+` PCM) + future graduation projection (`2029`) |
| **Rohan Verma** | 34 yrs (`1992-03-20`) | Graduation (`B.Com`) — Completed | Commerce • `58%` | `OBC` | Uttar Pradesh | OBC `+3/+5` age relaxation (UPSC 35 passes, SSC/IBPS 33 fails) + non-Gujarat State PSC notice |
| **Meera Nair** | 24 yrs (`2002-09-01`) | Graduation (`B.Sc` CS) — Completed | Engineering/CS • `56%` | `SC` | Delhi | SC reserved marks relaxation (`55%` on NIMCET vs `60%` Gen, `45%` on CAT) |
| **Kabir Joshi** | 19 yrs (`2007-07-15`) | 12th — Completed | Science (PCB) • `81%` | `GENERAL` | Gujarat | Stream mismatch detection (`PCB` lacks Mathematics required for JEE Main) |
| **Ananya Desai** | 21 yrs (`2005-02-14`) | B.Tech/B.E. — Pursuing (Pre-Final / 3rd Yr) | Engineering/CS • `7.8 CGPA` (~74.1%) | `EWS` | Gujarat | GATE 3rd-year eligibility (`Eligible`) vs Final-year-only exams (`Eligible in 2027`) |

---

## 2. Observed Automated Verification Results

### A. `npx jiti scripts/test_milestone2_eligibility.ts` — **PASS (`24/24` exam assertions + `3/3` exact-age assertions)**
- **Aarav Patel:**
  - `UPSC CSE` → `Not Eligible` (`Age 20 yrs is below minimum 21 yrs`) | **What-If Insight:** `Eligible in 2027`
  - `GATE CS` → `Conditionally Eligible` (Final-year pursuing provisionally eligible)
  - `GPSC Class 1-2` → `Conditionally Eligible` (Gujarat domicile passes; Final-year pursuing provisional)
  - `SSC CGL` → `Not Eligible` (Completed degree required by cutoff) | **What-If Insight:** `Eligible in 2027`
  - `CAT` → `Conditionally Eligible` (Final-year pursuing allowed; `8.4 CGPA ~79.8% >= 50%`)
  - `NIMCET` → `Conditionally Eligible` (Final-year pursuing allowed; `8.4 CGPA ~79.8% >= 60%`)
- **Priya Sharma:**
  - `JEE Main` → `Eligible` (`12th Completed`, `Science PCM`, `84% >= 75%`)
  - `UPSC CSE` / `GATE CS` → `Not Eligible` (`12th` below Graduation) | **What-If Insight:** `Eligible in 2029`
- **Rohan Verma:**
  - `UPSC CSE` → `Eligible` (`Age 34 <= 35` with `+3` yrs OBC relaxation)
  - `GPSC Class 1-2` → `Conditionally Eligible` (Age passes `20–40`; Uttar Pradesh domicile conditional note)
  - `SSC CGL` & `IBPS PO` → `Not Eligible` (`Age 34 > 33` effective OBC limit)
  - `CAT` → `Eligible` (`58% >= 50%`)
  - `NIMCET` → `Not Eligible` (Commerce stream lacks B.Sc/BCA/B.Tech Maths/CS requirement)
- **Meera Nair:**
  - `NIMCET` → `Eligible` (`56% >= 55%` SC relaxation threshold)
  - `CAT`, `UPSC CSE`, `IBPS PO`, `CDS` → `Eligible`
- **Kabir Joshi:**
  - `JEE Main` → `Not Eligible` (Science PCB lacks Mathematics even though `81% >= 75%`)
- **Ananya Desai:**
  - `GATE CS` → `Eligible` (`Pursuing (Pre-Final)` 3rd year allowed by GATE)
  - `UPSC CSE` & `CAT` → `Not Eligible` (Pre-final year) | **What-If Insight:** `Eligible in 2027`

### B. Regression & Build Verification (All Executed After Final Edits)
- `npx jiti scripts/test_engines.ts` → **PASS** (`All tests completed successfully!`)
- `npx tsc --noEmit` → **PASS** (`exit 0`)
- `npm run lint` → **PASS** (`exit 0`)
- `npm run build` → **PASS** (`exit 0`, Next.js 16.3.0 Turbopack, `39/39` routes compiled)

---

## 3. Edge-Case Bugs Caught & Fixed During Testing
1. **Substring Collision on `"Pre-Final"` vs `"Final"`:** Initially `statusRaw.includes('final')` matched `"Pursuing (Pre-Final)"`, misclassifying 3rd-year students as final-year candidates. Reordering the check so `isPreFinalYear` evaluates before `isFinalYear` resolved this deterministically.
2. **Pre-Final Projection Horizon:** For 3rd-year students (`Ananya Desai`) targeting exams that accept final-year students (`UPSC CSE`, `CAT`), the What-If horizon was computing `2` years instead of `1` year until final year (`2027`). Updated `yearsToEduEligibility = examEdu.allowsFinalYear ? 1 : 2`.
3. **Guest Profile Name Override Guard:** Existing Milestone 1 layout/profile hydration overwrote synthetic names containing `"Aarav"` with a hardcoded string; removed that override so editing and testing synthetic personas in Guest Demo mode persists accurately.
