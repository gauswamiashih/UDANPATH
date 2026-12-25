-- =====================================================================
-- Migration: 102_milestone2_student_profile_and_exams.sql
-- Description: Milestone 2 Student Profile structured fields and seeded
--              Indian competitive exams (GPSC Class 1-2, CAT, CDS,
--              JEE Main, NIMCET, GATE CS, UPSC CSE, SSC CGL, IBPS PO)
--              aligned to the exact live Supabase schema.
-- =====================================================================

-- 1. Extend student_profiles cleanly with Milestone 2 structured fields
ALTER TABLE IF EXISTS public.student_profiles
  ADD COLUMN IF NOT EXISTS education_status VARCHAR(60),
  ADD COLUMN IF NOT EXISTS current_year VARCHAR(60),
  ADD COLUMN IF NOT EXISTS score_type VARCHAR(20) DEFAULT 'Percentage',
  ADD COLUMN IF NOT EXISTS target_sectors TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Ensure slug exists on exams if migrating from an older baseline
ALTER TABLE IF EXISTS public.exams
  ADD COLUMN IF NOT EXISTS slug VARCHAR(200);

-- 2. Ensure required exam categories exist
INSERT INTO public.exam_categories (id, name, slug, description, display_order)
VALUES
    ('a1000000-0000-0000-0000-000000000001', 'Engineering & Tech', 'engineering-technical', 'Graduate technical, PSU, and R&D competitive exams.', 1),
    ('a1000000-0000-0000-0000-000000000002', 'Civil Services', 'civil-services-govt', 'National administrative and central government examinations.', 2),
    ('a1000000-0000-0000-0000-000000000003', 'Banking', 'banking-finance', 'Public sector banking officer and clerical recruitments.', 3),
    ('a1000000-0000-0000-0000-000000000004', 'State PSC', 'state-psc', 'State Public Service Commission administrative examinations.', 4),
    ('a1000000-0000-0000-0000-000000000005', 'Defence', 'defence', 'Combined Defence Services and armed forces officer entries.', 5),
    ('a1000000-0000-0000-0000-000000000006', 'Management', 'management', 'National postgraduate management entrance examinations.', 6)
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed realistic Indian competitive exams (idempotent via short_name)
INSERT INTO public.exams (
    id, category_id, name, short_name, organization, description,
    qualification_levels, degrees, eligible_branches, minimum_qualification,
    minimum_age, maximum_age, age_relaxation, eligible_categories, eligible_states,
    minimum_percentage, application_status, official_website,
    source_url, verification_status
)
VALUES
    (
        'b1000000-0000-0000-0000-000000000001',
        'a1000000-0000-0000-0000-000000000001',
        'GATE 2026 (Computer Science & IT)',
        'GATE CS',
        'IIT Guwahati',
        'National examination for M.Tech/Ph.D admissions and PSU recruitment.',
        ARRAY['Graduate', 'Post Graduate'],
        ARRAY['B.Tech', 'B.E.', 'MCA', 'M.Sc (CS/IT)'],
        ARRAY['Computer Science', 'Information Technology', 'Computer Engineering', 'Engineering/CS'],
        'B.Tech / B.E.',
        18, 99,
        '{"OBC": 0, "SC": 0, "ST": 0, "PWD": 0}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        0.00,
        'Active',
        'https://gate.iitk.ac.in',
        'https://gate.iitk.ac.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000002',
        'a1000000-0000-0000-0000-000000000002',
        'UPSC Civil Services Examination (IAS / IPS)',
        'UPSC CSE',
        'Union Public Service Commission',
        'National civil services entrance exam for IAS, IPS, IFS, and IRS.',
        ARRAY['Graduate'],
        ARRAY['Graduate', 'B.A.', 'B.Sc', 'B.Com', 'B.Tech', 'MBBS'],
        ARRAY['All Streams'],
        'Graduate',
        21, 32,
        '{"OBC": 3, "SC": 5, "ST": 5, "PWD": 10}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        0.00,
        'Active',
        'https://upsc.gov.in',
        'https://upsc.gov.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000003',
        'a1000000-0000-0000-0000-000000000003',
        'IBPS Probationary Officer (CRP XV)',
        'IBPS PO',
        'Institute of Banking Personnel Selection',
        'Management officer cadre entrance across 11 nationalized public sector banks.',
        ARRAY['Graduate'],
        ARRAY['Graduate', 'Any Degree'],
        ARRAY['All Streams'],
        'Graduate',
        20, 30,
        '{"OBC": 3, "SC": 5, "ST": 5, "PWD": 10}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        0.00,
        'Active',
        'https://ibps.in',
        'https://ibps.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000004',
        'a1000000-0000-0000-0000-000000000004',
        'GPSC Class 1-2 (Dy. Collector / Dy.SP)',
        'GPSC Class 1-2',
        'Gujarat Public Service Commission',
        'Premier Gujarat State Civil Services examination recruiting Class-1 and Class-2 officers.',
        ARRAY['Graduation', 'Graduate', 'Post-Graduation'],
        ARRAY['Graduate', 'Any Degree'],
        ARRAY['All Streams'],
        'Graduate',
        20, 35,
        '{"OBC": 5, "SC": 5, "ST": 5, "EWS": 5, "PWD": 10}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['Gujarat'],
        0.00,
        'Upcoming',
        'https://gpsc.gujarat.gov.in',
        'https://gpsc.gujarat.gov.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000005',
        'a1000000-0000-0000-0000-000000000006',
        'CAT (Common Admission Test)',
        'CAT',
        'Indian Institutes of Management (IIM)',
        'National management entrance exam for MBA/PGDM admission across 21 IIMs.',
        ARRAY['Graduation', 'Graduate'],
        ARRAY['Graduate', 'Any Degree'],
        ARRAY['All Streams'],
        'Graduate',
        18, 99,
        '{"OBC": 0, "SC": 0, "ST": 0, "PWD": 0}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        50.00,
        'Upcoming',
        'https://iimcat.ac.in',
        'https://iimcat.ac.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000006',
        'a1000000-0000-0000-0000-000000000005',
        'UPSC Combined Defence Services (CDS)',
        'CDS',
        'Union Public Service Commission',
        'National defence officer entrance exam for IMA, INA, AFA, and OTA.',
        ARRAY['Graduation', 'Graduate', 'B.Tech/B.E.'],
        ARRAY['Graduate', 'Any Degree'],
        ARRAY['All Streams'],
        'Graduate',
        19, 25,
        '{"OBC": 0, "SC": 0, "ST": 0}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        0.00,
        'Active',
        'https://upsc.gov.in',
        'https://upsc.gov.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000007',
        'a1000000-0000-0000-0000-000000000001',
        'JEE Main (Engineering Entrance)',
        'JEE Main',
        'National Testing Agency (NTA)',
        'National undergraduate engineering entrance test for B.E./B.Tech admission to NITs and IIITs.',
        ARRAY['12th', 'Class 12', 'Diploma'],
        ARRAY['12th', 'Senior Secondary', 'Diploma'],
        ARRAY['Science (PCM)', 'Engineering/CS', 'PCM', 'PCMB'],
        '12th Pass (PCM)',
        16, 25,
        '{"OBC": 0, "SC": 0, "ST": 0}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        75.00,
        'Upcoming',
        'https://jeemain.nta.nic.in',
        'https://jeemain.nta.nic.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000008',
        'a1000000-0000-0000-0000-000000000001',
        'NIMCET (NIT MCA Entrance)',
        'NIMCET',
        'National Institutes of Technology (NIT)',
        'Common entrance test for MCA admission across participating NITs.',
        ARRAY['Graduation', 'Graduate', 'B.Tech/B.E.'],
        ARRAY['B.Sc', 'BCA', 'B.Tech', 'B.E.'],
        ARRAY['Computer Science', 'BCA', 'B.Sc (IT/CS/Maths)', 'Engineering/CS'],
        'B.Sc / BCA / B.Tech',
        18, 99,
        '{"OBC": 0, "SC": 0, "ST": 0}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        60.00,
        'Active',
        'https://nimcet.admissions.nic.in',
        'https://nimcet.admissions.nic.in',
        'VERIFIED'
    ),
    (
        'b1000000-0000-0000-0000-000000000009',
        'a1000000-0000-0000-0000-000000000002',
        'SSC Combined Graduate Level (CGL)',
        'SSC CGL',
        'Staff Selection Commission',
        'Recruitment for Group B Gazetted & Non-Gazetted Officer positions across Central Ministries.',
        ARRAY['Graduate'],
        ARRAY['Graduate', 'Any Degree'],
        ARRAY['All Streams'],
        'Graduate',
        18, 30,
        '{"OBC": 3, "SC": 5, "ST": 5, "PWD": 10}'::jsonb,
        ARRAY['GENERAL', 'OBC', 'SC', 'ST', 'EWS'],
        ARRAY['All India'],
        0.00,
        'Active',
        'https://ssc.gov.in',
        'https://ssc.gov.in',
        'VERIFIED'
    )
ON CONFLICT (short_name) DO NOTHING;

-- 4. Seed corresponding exam_eligibility rows (aligned with live schema)
INSERT INTO public.exam_eligibility (
    id, exam_id, min_age, max_age_general, age_relaxation_obc, age_relaxation_sc_st, age_relaxation_pwd,
    min_education, eligible_streams, min_percentage
)
VALUES
    ('c1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 18, 99, 0, 0, 0, 'B.Tech', ARRAY['Computer Science', 'Information Technology', 'Computer Engineering', 'Engineering/CS'], 0.00),
    ('c1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000002', 21, 32, 3, 5, 10, 'Graduate', ARRAY['All Streams'], 0.00),
    ('c1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000003', 20, 30, 3, 5, 10, 'Graduate', ARRAY['All Streams'], 0.00),
    ('c1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000004', 20, 35, 5, 5, 10, 'Graduate', ARRAY['All Streams'], 0.00),
    ('c1000000-0000-0000-0000-000000000005', 'b1000000-0000-0000-0000-000000000005', 18, 99, 0, 0, 0, 'Graduate', ARRAY['All Streams'], 50.00),
    ('c1000000-0000-0000-0000-000000000006', 'b1000000-0000-0000-0000-000000000006', 19, 25, 0, 0, 0, 'Graduate', ARRAY['All Streams'], 0.00),
    ('c1000000-0000-0000-0000-000000000007', 'b1000000-0000-0000-0000-000000000007', 16, 25, 0, 0, 0, '12th', ARRAY['Science (PCM)'], 75.00),
    ('c1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000008', 18, 99, 0, 0, 0, 'Graduate', ARRAY['Computer Science', 'BCA', 'B.Sc (IT/CS/Maths)', 'Engineering/CS'], 60.00),
    ('c1000000-0000-0000-0000-000000000009', 'b1000000-0000-0000-0000-000000000009', 18, 30, 3, 5, 10, 'Graduate', ARRAY['All Streams'], 0.00)
ON CONFLICT (id) DO NOTHING;
