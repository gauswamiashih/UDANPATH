-- =====================================================================
-- UDANPATH: Synthetic Demo Seed Data (Week 2 Milestone 1)
-- PRIVACY NOTICE: 100% synthetic/made-up sample records ONLY.
-- No real student names, emails, phone numbers, or credentials.
-- Safe and idempotent (ON CONFLICT DO NOTHING).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. SYNTHETIC EXAM CATEGORIES
-- ---------------------------------------------------------------------
INSERT INTO public.exam_categories (id, name, slug, description, display_order)
VALUES
    ('a1000000-0000-0000-0000-000000000001', 'Engineering & Technical', 'engineering-technical', 'Graduate technical, PSU, and R&D competitive exams.', 1),
    ('a1000000-0000-0000-0000-000000000002', 'Civil Services & Govt', 'civil-services-govt', 'National administrative and central government examinations.', 2),
    ('a1000000-0000-0000-0000-000000000003', 'Banking & Finance', 'banking-finance', 'Public sector banking officer and clerical recruitments.', 3)
ON CONFLICT (slug) DO NOTHING;

-- ---------------------------------------------------------------------
-- 2. SYNTHETIC / REFERENCE COMPETITIVE EXAMS
-- Note: Dates marked as reference demo cycles; verify official notices.
-- ---------------------------------------------------------------------
INSERT INTO public.exams (
    id, category_id, name, short_name, slug, organization, description,
    minimum_age, maximum_age, eligible_categories, eligible_branches,
    minimum_percentage, application_status, official_website,
    source_url, verification_status
)
VALUES
    (
        'b1000000-0000-0000-0000-000000000001',
        'a1000000-0000-0000-0000-000000000001',
        'GATE Computer Science & Information Technology (Synthetic Sample)',
        'DEMO_GATE_CS',
        'demo-gate-cs',
        'IIT / IISc Coordinating Institute',
        'Synthetic sample record mirroring GATE CS graduate engineering entrance.',
        18, 99,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['Computer Engineering', 'Computer Science', 'Information Technology'],
        0.00,
        'Upcoming',
        'https://gate.iitk.ac.in',
        'https://gate.iitk.ac.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000002',
        'a1000000-0000-0000-0000-000000000002',
        'UPSC Civil Services Examination (Synthetic Sample)',
        'DEMO_UPSC_CSE',
        'demo-upsc-cse',
        'Union Public Service Commission',
        'Synthetic sample record mirroring UPSC CSE Prelims and Mains track.',
        21, 32,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All Streams'],
        0.00,
        'Upcoming',
        'https://upsc.gov.in',
        'https://upsc.gov.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000003',
        'a1000000-0000-0000-0000-000000000003',
        'IBPS Probationary Officer CRP (Synthetic Sample)',
        'DEMO_IBPS_PO',
        'demo-ibps-po',
        'Institute of Banking Personnel Selection',
        'Synthetic sample record mirroring IBPS PO banking recruitment.',
        20, 30,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All Streams'],
        0.00,
        'Upcoming',
        'https://ibps.in',
        'https://ibps.in',
        'VERIFIED'
    )
ON CONFLICT (short_name) DO NOTHING;

-- ---------------------------------------------------------------------
-- 3. SYNTHETIC EXAM ELIGIBILITY & MILESTONES
-- ---------------------------------------------------------------------
INSERT INTO public.exam_eligibility (
    id, exam_id, min_age, max_age_general, age_relaxation_obc, age_relaxation_sc_st,
    min_education, eligible_streams, min_percentage, accepts_all_degrees, accepts_all_branches
)
VALUES
    (
        'c1000000-0000-0000-0000-000000000001',
        'b1000000-0000-0000-0000-000000000001',
        18, 99, 0, 0, 'B.Tech',
        ARRAY['Computer Engineering', 'Computer Science', 'IT'],
        0.00, FALSE, FALSE
    ),
    (
        'c1000000-0000-0000-0000-000000000002',
        'b1000000-0000-0000-0000-000000000002',
        21, 32, 3, 5, 'Graduate',
        ARRAY['All Streams'],
        0.00, TRUE, TRUE
    )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.exam_milestones (
    exam_id, tier, duration_months, phase_order, phase_name, timeline, tasks
)
VALUES
    (
        'b1000000-0000-0000-0000-000000000001',
        'Tier 1', 6, 1,
        'Phase 1: Mathematical Foundations (Synthetic)',
        'Weeks 1-4',
        '["Review Discrete Math & Linear Algebra", "Build formula flashcards", "Solve 30 topic PYQs"]'::jsonb
    ),
    (
        'b1000000-0000-0000-0000-000000000001',
        'Tier 1', 6, 2,
        'Phase 2: Core CS & CBT Simulation (Synthetic)',
        'Months 2-4',
        '["Complete Algorithms, OS, DBMS", "Attempt timed CBT mock tests", "Log mistakes weekly"]'::jsonb
    )
ON CONFLICT (exam_id, tier, phase_order) DO NOTHING;

-- ---------------------------------------------------------------------
-- 4. SYNTHETIC DEMO USERS & PROFILES (Only if public.users is present)
-- Uses fictional placeholder emails: demo_student_01@example.com, etc.
-- ---------------------------------------------------------------------
INSERT INTO public.users (id, email, full_name, role, is_active)
VALUES
    ('d1000000-0000-0000-0000-000000000001', 'demo_student_01@example.com', 'Demo Student 01', 'student', TRUE),
    ('d1000000-0000-0000-0000-000000000002', 'demo_student_02@example.com', 'Demo Student 02', 'student', TRUE),
    ('d1000000-0000-0000-0000-000000000003', 'demo_coordinator_01@example.com', 'Demo Coordinator 01', 'exam_coordinator', TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.student_profiles (
    user_id, date_of_birth, gender, category, state,
    highest_qualification, stream, degree, branch,
    percentage_aggregate, class_10_marks, class_12_marks, science_combo
)
VALUES
    (
        'd1000000-0000-0000-0000-000000000001',
        '2004-06-15', 'Female', 'GENERAL', 'Maharashtra',
        'Undergraduate', 'Engineering', 'B.Tech', 'Computer Engineering',
        8.40, 91.00, 88.50, 'PCM'
    ),
    (
        'd1000000-0000-0000-0000-000000000002',
        '2008-03-10', 'Male', 'OBC', 'Gujarat',
        'Class 12', 'Science', '12th', 'Science',
        82.00, 86.00, 82.00, 'PCM'
    )
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.user_preferences (
    user_id, study_time, preparation_mode, language_preference, target_year, preparation_status
)
VALUES
    ('d1000000-0000-0000-0000-000000000001', '6-8 hours/day', 'Online + Self Study', 'English', 2027, 'Active Preparation'),
    ('d1000000-0000-0000-0000-000000000002', '4-6 hours/day', 'Self Study', 'English', 2027, 'Beginner')
ON CONFLICT (user_id) DO NOTHING;

-- Note: Tables referencing auth.users(id) (user_bookmarks, mock_test_attempts,
-- ai_chat_sessions, user_study_timetables, user_notifications) should be seeded
-- using real auth.uid() UUIDs created in Supabase Authentication > Users.
