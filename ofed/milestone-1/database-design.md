# Milestone 1 — Database Design & Relational Schema: UdanPath

> **Database Engine:** PostgreSQL (Supabase)  
> **Consolidated Reference DDL:** [schema.sql](file:///d:/MINOR-PROJECT_84/docs/milestone-1/schema.sql)  
> **Week 2 Incremental Migration:** [101_milestone1_core_and_ai_prep.sql](file:///d:/MINOR-PROJECT_84/supabase/migrations/101_milestone1_core_and_ai_prep.sql)  
> **Synthetic Seed Script:** [seed_synthetic.sql](file:///d:/MINOR-PROJECT_84/supabase/seed_synthetic.sql)

---

## 1. Repository Database Audit Summary

Inspection of `supabase/migrations/` and `docs/` showed that the repository already contains **13 incremental SQL migrations** (`01_dynamic_roadmaps.sql` through `100_add_missing_profile_fields.sql` and `20260811_*`) plus baseline definitions in `docs/schema.sql` and `docs/01_comprehensive_schema.sql`.

### Identified Gaps Addressed in Week 2 (`101_milestone1_core_and_ai_prep.sql`)
1. **Missing Relational Support for Newer App Modules:** `/student/mock-test`, `/student/ai`, and `/student` study timetables operated only via client state / `localStorage`. Added `mock_test_attempts`, `ai_chat_sessions`, `ai_chat_messages`, and `user_study_timetables` with strict foreign keys and check constraints.
2. **RLS Coverage & Over-Permissive Policy Fix:** Added RLS policies to `user_interests_mapping`, `user_career_goals_mapping`, `user_target_exams_mapping`, and `user_study_progress`, and tightened the `exam_milestones` write policy in `01_dynamic_roadmaps.sql` to verify `auth.role() = 'service_role'` rather than `USING (true)`.
3. **Consolidated Clean Reference Schema:** Created `docs/milestone-1/schema.sql` so Milestone 1 reviewers can inspect a single coherent schema matching the ER diagram below.

---

## 2. Mermaid Entity-Relationship Diagram (Exact Match to `docs/milestone-1/schema.sql`)

```mermaid
erDiagram
    users ||--o| student_profiles : "has profile"
    users ||--o| user_preferences : "has preferences"
    users ||--o{ user_study_progress : "tracks progress"
    users ||--o{ user_bookmarks : "bookmarks"
    users ||--o{ user_notifications : "receives"
    users ||--o{ mock_test_attempts : "submits"
    users ||--o{ ai_chat_sessions : "starts"
    users ||--o{ user_study_timetables : "schedules"
    users ||--o{ user_data_corrections : "reports"

    ai_chat_sessions ||--o{ ai_chat_messages : "contains"

    exam_categories ||--o{ exams : "categorizes"
    exams ||--o{ exam_eligibility : "defines rules"
    exams ||--o| exam_dates : "schedules cycle"
    exams ||--o{ exam_milestones : "structures prep"
    exams ||--o{ user_bookmarks : "saved in"
    exams ||--o{ user_study_progress : "tracked for"

    users {
        uuid id PK
        varchar email UK
        varchar full_name
        varchar role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    student_profiles {
        uuid id PK
        uuid user_id FK
        date date_of_birth
        varchar gender
        varchar category
        varchar state
        varchar highest_qualification
        varchar stream
        varchar degree
        varchar branch
        numeric percentage_aggregate
        numeric class_10_marks
        numeric class_12_marks
        varchar science_combo
        varchar budget
        varchar college_preference
        timestamptz created_at
        timestamptz updated_at
    }

    user_preferences {
        uuid user_id PK
        varchar study_time
        varchar preparation_mode
        varchar language_preference
        int target_year
        varchar preparation_status
        timestamptz created_at
    }

    exam_categories {
        uuid id PK
        varchar name UK
        varchar slug UK
        text description
        int display_order
        timestamptz created_at
    }

    exams {
        uuid id PK
        uuid category_id FK
        varchar name
        varchar short_name UK
        varchar slug UK
        varchar organization
        text description
        int minimum_age
        int maximum_age
        jsonb age_relaxation
        text_arr eligible_categories
        text_arr eligible_branches
        numeric minimum_percentage
        varchar application_status
        text official_website
        text source_url
        varchar verification_status
        timestamptz last_verified_at
        timestamptz created_at
        timestamptz updated_at
    }

    exam_eligibility {
        uuid id PK
        uuid exam_id FK
        int min_age
        int max_age_general
        int age_relaxation_obc
        int age_relaxation_sc_st
        int age_relaxation_pwd
        varchar min_education
        text_arr eligible_streams
        numeric min_percentage
        boolean accepts_all_degrees
        boolean accepts_all_branches
        timestamptz created_at
    }

    exam_dates {
        uuid id PK
        uuid exam_id FK
        date notification_release_date
        date application_start_date
        date application_end_date
        date admit_card_date
        date exam_start_date
        date result_date
        varchar verification_status
        timestamptz updated_at
    }

    exam_milestones {
        uuid id PK
        uuid exam_id FK
        varchar tier
        int duration_months
        int phase_order
        varchar phase_name
        varchar timeline
        jsonb tasks
        timestamptz created_at
    }

    user_bookmarks {
        uuid id PK
        uuid user_id FK
        uuid exam_id FK
        timestamptz created_at
    }

    user_study_progress {
        uuid id PK
        uuid user_id FK
        uuid exam_id FK
        text notes
        boolean is_completed
        timestamptz completed_at
        timestamptz created_at
    }

    user_notifications {
        uuid id PK
        uuid user_id FK
        varchar type
        varchar title
        text body
        boolean read
        timestamptz created_at
    }

    mock_test_attempts {
        uuid id PK
        uuid user_id FK
        varchar exam_code
        varchar exam_title
        int total_questions
        int attempted_count
        int correct_count
        int incorrect_count
        numeric total_marks
        numeric scored_marks
        numeric negative_deduction
        numeric accuracy_pct
        int time_taken_seconds
        jsonb responses
        timestamptz submitted_at
    }

    ai_chat_sessions {
        uuid id PK
        uuid user_id FK
        varchar agent_persona
        varchar title
        timestamptz created_at
        timestamptz updated_at
    }

    ai_chat_messages {
        uuid id PK
        uuid session_id FK
        uuid user_id FK
        varchar role
        text content
        varchar confidence_level
        timestamptz created_at
    }

    user_study_timetables {
        uuid id PK
        uuid user_id FK
        varchar slot_label
        time start_time
        time end_time
        varchar task_title
        varchar category
        boolean is_active
        timestamptz created_at
    }

    user_data_corrections {
        uuid id PK
        uuid user_id FK
        varchar entity_type
        uuid entity_id
        varchar error_type
        text user_comment
        varchar status
        timestamptz created_at
    }
```

---

## 3. Row-Level Security (RLS) & Privacy Matrix

| Table | RLS Enabled | Read Policy | Write / Mutate Policy | Privacy Notes |
| :--- | :--- | :--- | :--- | :--- |
| `users` | Yes | `auth.uid() = id` | Service Role / Auth Trigger | Prevents cross-user email leakage |
| `student_profiles` | Yes | `auth.uid() = user_id` | `auth.uid() = user_id` | Isolates DOB, category, marks & domicile |
| `user_preferences` | Yes | `auth.uid() = user_id` | `auth.uid() = user_id` | Isolates personal study preferences |
| `exam_categories`, `exam_eligibility`, `exam_milestones` | Yes | Public (`true`) | `service_role` only | Non-PII public reference catalog |
| `exams`, `exam_dates` | Yes | Public only where `verification_status = 'VERIFIED'` | `service_role` only | Prevents unverified/draft data from leaking |
| `user_bookmarks`, `user_study_progress`, `user_notifications` | Yes | `auth.uid() = user_id` | `auth.uid() = user_id` | Strict user ownership |
| `mock_test_attempts`, `user_study_timetables` | Yes | `auth.uid() = user_id` | `auth.uid() = user_id` | Personal test scores & schedules protected |
| `ai_chat_sessions`, `ai_chat_messages` | Yes | `auth.uid() = user_id` | `auth.uid() = user_id` | Private counseling chat logs protected |
| `user_data_corrections` | Yes | `auth.uid() = user_id` | `auth.uid() = user_id` | Reporters see only their own reports |

---

## 4. Key Schema Design Decisions & Trade-offs

1. **Deterministic Rules + Normalized Master Data vs. Pure JSONB:** Eligibility evaluation needs both fast numeric bounds (`minimum_age`, `maximum_age`, `minimum_percentage`) and flexible arrays/JSONB (`age_relaxation`, `eligible_branches`). Combining structured columns in `exam_eligibility` with normalized mapping tables (`exam_degrees`, `exam_branches` in `20260811_dynamic_recommendations.sql`) supports exact filtering without expensive JSON scans.
2. **Verification Metadata Columns:** Adding `verification_status`, `source_url`, and `last_verified_at` directly on `exams` and `exam_dates` guarantees that unverified or draft records are blocked by RLS from reaching students until verified.
3. **Resilient Dual Persistence:** Because local evaluation/demo runs may operate without a live Supabase connection, client-side fallback stores (`lib/examsData.ts`, `lib/masterDataFallback.ts`, `localStorage`) mirror the exact schema contract used by `lib/dbService.ts` and `lib/serverDbService.ts`.
