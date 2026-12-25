-- =====================================================================
-- UDANPATH: Milestone 1 Consolidated PostgreSQL / Supabase Schema
-- Matches the Mermaid ER Diagram in docs/milestone-1/database-design.md
-- Strictly no PII secrets; all user-owned tables protected by RLS.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------
-- 1. CORE USER & PROFILE ENTITIES
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'student'
        CHECK (role IN ('student', 'exam_coordinator', 'coordinator', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public.student_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    date_of_birth DATE,
    gender VARCHAR(20),
    category VARCHAR(20) NOT NULL DEFAULT 'GENERAL'
        CHECK (category IN ('GENERAL', 'OBC', 'SC', 'ST', 'EWS', 'PWD')),
    state VARCHAR(100),
    highest_qualification VARCHAR(100),
    stream VARCHAR(100),
    degree VARCHAR(100),
    branch VARCHAR(150),
    percentage_aggregate NUMERIC(5,2),
    class_10_marks NUMERIC(5,2),
    class_12_marks NUMERIC(5,2),
    science_combo VARCHAR(50),
    budget VARCHAR(100),
    college_preference VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public.user_preferences (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    study_time VARCHAR(50),
    preparation_mode VARCHAR(50),
    language_preference VARCHAR(50),
    target_year INT,
    preparation_status VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- ---------------------------------------------------------------------
-- 2. COMPETITIVE EXAMS, ELIGIBILITY & ROADMAP ENTITIES
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.exam_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public.exams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID REFERENCES public.exam_categories(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(50) UNIQUE NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    organization VARCHAR(150) NOT NULL,
    description TEXT,
    minimum_age INT NOT NULL DEFAULT 18,
    maximum_age INT NOT NULL DEFAULT 32,
    age_relaxation JSONB NOT NULL DEFAULT '{"OBC": 3, "SC": 5, "ST": 5, "PWD": 10}'::jsonb,
    eligible_categories TEXT[] NOT NULL DEFAULT ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
    eligible_branches TEXT[] NOT NULL DEFAULT ARRAY['All Streams'],
    minimum_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    application_status VARCHAR(50) NOT NULL DEFAULT 'Upcoming'
        CHECK (application_status IN ('Active', 'Upcoming', 'Closed', 'Draft')),
    official_website TEXT,
    source_url TEXT,
    verification_status VARCHAR(50) NOT NULL DEFAULT 'VERIFIED'
        CHECK (verification_status IN ('DRAFT', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED')),
    last_verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public.exam_eligibility (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    min_age INT NOT NULL,
    max_age_general INT NOT NULL,
    age_relaxation_obc INT NOT NULL DEFAULT 3,
    age_relaxation_sc_st INT NOT NULL DEFAULT 5,
    age_relaxation_pwd INT NOT NULL DEFAULT 10,
    min_education VARCHAR(100) NOT NULL,
    eligible_streams TEXT[],
    min_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    accepts_all_degrees BOOLEAN NOT NULL DEFAULT FALSE,
    accepts_all_branches BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public.exam_dates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID UNIQUE NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    notification_release_date DATE,
    application_start_date DATE,
    application_end_date DATE,
    admit_card_date DATE,
    exam_start_date DATE,
    result_date DATE,
    verification_status VARCHAR(50) NOT NULL DEFAULT 'PENDING_REVIEW'
        CHECK (verification_status IN ('VERIFIED', 'PENDING_REVIEW', 'UNVERIFIED', 'REJECTED')),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.exam_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    tier VARCHAR(50) NOT NULL,
    duration_months INT NOT NULL,
    phase_order INT NOT NULL,
    phase_name VARCHAR(255) NOT NULL,
    timeline VARCHAR(100) NOT NULL,
    tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(exam_id, tier, phase_order)
);

-- ---------------------------------------------------------------------
-- 3. USER SAVED EXAMS, PROGRESS, NOTIFICATIONS, MOCKS & AI SESSIONS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, exam_id)
);

CREATE TABLE IF NOT EXISTS public.user_study_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    exam_id UUID REFERENCES public.exams(id) ON DELETE CASCADE,
    notes TEXT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public.user_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'date', 'match')),
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.mock_test_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    exam_code VARCHAR(100) NOT NULL,
    exam_title VARCHAR(255) NOT NULL,
    total_questions INT NOT NULL CHECK (total_questions > 0),
    attempted_count INT NOT NULL DEFAULT 0,
    correct_count INT NOT NULL DEFAULT 0,
    incorrect_count INT NOT NULL DEFAULT 0,
    total_marks NUMERIC(6,2) NOT NULL,
    scored_marks NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    negative_deduction NUMERIC(6,2) NOT NULL DEFAULT 0.00,
    accuracy_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    time_taken_seconds INT NOT NULL DEFAULT 0,
    responses JSONB NOT NULL DEFAULT '{}'::jsonb,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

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

CREATE TABLE IF NOT EXISTS public.user_study_timetables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    slot_label VARCHAR(100) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    task_title VARCHAR(255) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'Core Theory',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.user_data_corrections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    error_type VARCHAR(100) NOT NULL,
    user_comment TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'In Review', 'Resolved', 'Rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ---------------------------------------------------------------------
-- 4. PERFORMANCE INDEXES
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_exams_category ON public.exams(category_id);
CREATE INDEX IF NOT EXISTS idx_exams_short_name ON public.exams(short_name);
CREATE INDEX IF NOT EXISTS idx_exams_slug ON public.exams(slug);
CREATE INDEX IF NOT EXISTS idx_exam_eligibility_exam_id ON public.exam_eligibility(exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_milestones_exam_tier ON public.exam_milestones(exam_id, tier);
CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_id ON public.user_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_study_progress_user_id ON public.user_study_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notifications_user_id ON public.user_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_mock_attempts_user_id ON public.mock_test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_sessions_user_id ON public.ai_chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_session_id ON public.ai_chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_timetables_user_id ON public.user_study_timetables(user_id);

-- ---------------------------------------------------------------------
-- 5. ROW-LEVEL SECURITY (RLS) POLICIES
-- ---------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_eligibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_study_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_study_timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_data_corrections ENABLE ROW LEVEL SECURITY;

-- Public Read Policies for Verified Reference Catalogs
CREATE POLICY "Public read exam categories" ON public.exam_categories FOR SELECT USING (true);
CREATE POLICY "Public read verified exams" ON public.exams FOR SELECT USING (verification_status = 'VERIFIED');
CREATE POLICY "Public read exam eligibility" ON public.exam_eligibility FOR SELECT USING (true);
CREATE POLICY "Public read verified exam dates" ON public.exam_dates FOR SELECT USING (verification_status = 'VERIFIED');
CREATE POLICY "Public read exam milestones" ON public.exam_milestones FOR SELECT USING (true);

-- Strict Per-User Isolation Policies
CREATE POLICY "Users read own user record" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users manage own profile" ON public.student_profiles FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own preferences" ON public.user_preferences FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own bookmarks" ON public.user_bookmarks FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own progress" ON public.user_study_progress FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own notifications" ON public.user_notifications FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own mock attempts" ON public.mock_test_attempts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own ai sessions" ON public.ai_chat_sessions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own ai messages" ON public.ai_chat_messages FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own timetables" ON public.user_study_timetables FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users insert own corrections" ON public.user_data_corrections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users view own corrections" ON public.user_data_corrections FOR SELECT USING (auth.uid() = user_id);
