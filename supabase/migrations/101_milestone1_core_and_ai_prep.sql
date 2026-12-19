-- =====================================================================
-- Migration: 101_milestone1_core_and_ai_prep.sql
-- Description: Week 2 Milestone 1 schema consolidation, AI Chat & CBT
--              Mock Test persistence tables, performance indexes, and
--              hardened Row-Level Security (RLS) policies.
-- =====================================================================

-- Enable UUID generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------
-- 1. CBT MOCK TEST ATTEMPTS (Supports /student/mock-test)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mock_test_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    exam_code VARCHAR(100) NOT NULL,               -- e.g., 'gate-cs-mock-1', 'upsc-prelims-mock-1'
    exam_title VARCHAR(255) NOT NULL,
    total_questions INT NOT NULL CHECK (total_questions > 0),
    attempted_count INT NOT NULL DEFAULT 0 CHECK (attempted_count >= 0),
    correct_count INT NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
    incorrect_count INT NOT NULL DEFAULT 0 CHECK (incorrect_count >= 0),
    total_marks NUMERIC(6,2) NOT NULL CHECK (total_marks > 0),
    scored_marks NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    negative_deduction NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    accuracy_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (accuracy_pct >= 0 AND accuracy_pct <= 100),
    time_taken_seconds INT NOT NULL DEFAULT 0 CHECK (time_taken_seconds >= 0),
    responses JSONB NOT NULL DEFAULT '{}'::jsonb,   -- Map of question_id -> selected option index
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mock_test_attempts_user_id ON public.mock_test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_mock_test_attempts_exam_code ON public.mock_test_attempts(exam_code);

-- ---------------------------------------------------------------------
-- 2. AI CAREER COUNSELOR SESSIONS & MESSAGES (Supports /student/ai)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    agent_persona VARCHAR(50) NOT NULL DEFAULT 'general'
        CHECK (agent_persona IN ('general', 'gate', 'upsc', 'banking', 'career')),
    title VARCHAR(255) NOT NULL DEFAULT 'Exam Guidance Session',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ai_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.ai_chat_sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    confidence_level VARCHAR(20) CHECK (confidence_level IN ('High', 'Medium', 'Low', 'Unverified')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_sessions_user_id ON public.ai_chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_chat_messages_session_id ON public.ai_chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_ai_chat_messages_user_id ON public.ai_chat_messages(user_id);

-- ---------------------------------------------------------------------
-- 3. DAILY STUDY TIMETABLE SLOTS (Supports /student timetable & .ics)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_study_timetables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    slot_label VARCHAR(100) NOT NULL,              -- e.g., '06:00 AM - 08:00 AM'
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    task_title VARCHAR(255) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'Core Theory',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_study_timetables_user_id ON public.user_study_timetables(user_id);

-- ---------------------------------------------------------------------
-- 4. HARDEN RLS ON NEW & EXISTING USER-OWNED TABLES
-- ---------------------------------------------------------------------
ALTER TABLE public.mock_test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_study_timetables ENABLE ROW LEVEL SECURITY;

-- mock_test_attempts policies
DROP POLICY IF EXISTS "Users can view own mock attempts" ON public.mock_test_attempts;
CREATE POLICY "Users can view own mock attempts"
    ON public.mock_test_attempts FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own mock attempts" ON public.mock_test_attempts;
CREATE POLICY "Users can insert own mock attempts"
    ON public.mock_test_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ai_chat_sessions policies
DROP POLICY IF EXISTS "Users can manage own ai sessions" ON public.ai_chat_sessions;
CREATE POLICY "Users can manage own ai sessions"
    ON public.ai_chat_sessions FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ai_chat_messages policies
DROP POLICY IF EXISTS "Users can manage own ai messages" ON public.ai_chat_messages;
CREATE POLICY "Users can manage own ai messages"
    ON public.ai_chat_messages FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- user_study_timetables policies
DROP POLICY IF EXISTS "Users can manage own study timetable" ON public.user_study_timetables;
CREATE POLICY "Users can manage own study timetable"
    ON public.user_study_timetables FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Tighten RLS on existing user tables safely (only if table exists in schema)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_interests_mapping') THEN
        ALTER TABLE public.user_interests_mapping ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Users manage own interest mappings" ON public.user_interests_mapping;
        CREATE POLICY "Users manage own interest mappings"
            ON public.user_interests_mapping FOR ALL
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_career_goals_mapping') THEN
        ALTER TABLE public.user_career_goals_mapping ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Users manage own goal mappings" ON public.user_career_goals_mapping;
        CREATE POLICY "Users manage own goal mappings"
            ON public.user_career_goals_mapping FOR ALL
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_target_exams_mapping') THEN
        ALTER TABLE public.user_target_exams_mapping ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Users manage own target exams" ON public.user_target_exams_mapping;
        CREATE POLICY "Users manage own target exams"
            ON public.user_target_exams_mapping FOR ALL
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_study_progress') THEN
        ALTER TABLE public.user_study_progress ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Users manage own study progress" ON public.user_study_progress;
        CREATE POLICY "Users manage own study progress"
            ON public.user_study_progress FOR ALL
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'exam_milestones') THEN
        DROP POLICY IF EXISTS "Enable all access for service role on exam_milestones" ON public.exam_milestones;
        DROP POLICY IF EXISTS "Service role only write on exam_milestones" ON public.exam_milestones;
        CREATE POLICY "Service role only write on exam_milestones"
            ON public.exam_milestones FOR ALL
            USING (auth.role() = 'service_role')
            WITH CHECK (auth.role() = 'service_role');
    END IF;
END $$;
