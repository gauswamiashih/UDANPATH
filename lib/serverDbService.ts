'use server';

import { supabaseAdmin } from './supabaseAdmin';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import {
  DEFAULT_MASTER_EDUCATION_LEVELS,
  DEFAULT_MASTER_INTERESTS,
  DEFAULT_MASTER_CAREER_GOALS,
  getFallbackDegrees,
  getFallbackStreams,
  getFallbackBranches
} from './masterDataFallback';

export async function fetchCatalogData() {
  try {
    const [
      { data: categories },
      { data: exams, error: examsErr },
      { data: examDates },
      { data: educationHierarchy }
    ] = await Promise.all([
      supabaseAdmin.from('exam_categories').select('*'),
      supabaseAdmin
        .from('exams')
        .select(`
          *,
          category_name:exam_categories(name),
          category_slug:exam_categories(slug),
          exam_eligibility(*)
        `)
        .eq('verification_status', 'VERIFIED'),
      supabaseAdmin.from('exam_dates').select('*'),
      supabaseAdmin.from('education_hierarchy').select('*')
    ]);

    if (examsErr) {
      console.error('Error fetching exams in fetchCatalogData:', examsErr.message);
    }

    const datesByExamId = new Map<string, any>();
    for (const d of examDates || []) {
      if (d.exam_id) datesByExamId.set(d.exam_id, d);
    }

    const enrichedExams = (exams || []).map((e: any) => ({
      ...e,
      exam_dates: datesByExamId.has(e.id) ? [datesByExamId.get(e.id)] : [],
    }));

    return { categories, exams: enrichedExams, educationHierarchy };
  } catch (error) {
    console.error('Error in fetchCatalogData:', error);
    return null;
  }
}

export async function saveUserProfileAdmin(userId: string, data: any) {
  try {
    // 0. Verify Session securely
    const cookieStore = await cookies();
    const supabaseAuth = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } }
    );
    const { data: { session } } = await supabaseAuth.auth.getSession();
    if (!session || session.user.id !== userId) {
      console.error('Unauthorized profile save attempt');
      return false;
    }

    // 0.5 Ensure public.users row exists (FK requirement for student_profiles) and update full_name
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    const cleanFullName = data.fullName && String(data.fullName).trim()
      ? String(data.fullName).trim()
      : session.user.user_metadata?.full_name || 'Aarav Patel';

    if (existingUser) {
      if (data.fullName && String(data.fullName).trim()) {
        await supabaseAdmin
          .from('users')
          .update({ full_name: cleanFullName })
          .eq('id', userId);
      }
    } else if (session.user.email) {
      await supabaseAdmin
        .from('users')
        .upsert([{
          id: userId,
          email: session.user.email,
          full_name: cleanFullName,
          role: 'student',
          is_active: true,
        }], { onConflict: 'id' });
    }

    // 1. Update student_profiles mapped to exact existing Postgres columns
    const rawScore = parseFloat(String(data.percentage ?? data.cgpa ?? '')) || null;
    const isCgpa = data.scoreType === 'CGPA' || (rawScore !== null && rawScore > 0 && rawScore <= 10);
    const pctAggregate = rawScore !== null ? (isCgpa ? Number((rawScore * 9.5).toFixed(2)) : rawScore) : null;
    const cgpaVal = rawScore !== null ? (isCgpa ? rawScore : Number((rawScore / 9.5).toFixed(2))) : null;

    const liveProfileData = {
      user_id: userId,
      date_of_birth: data.dob || null,
      category: (data.category || 'GENERAL').toUpperCase(),
      state: data.domicileState || data.state || null,
      highest_qualification: data.highestEducation || data.educationLevelName || data.degreeName || null,
      education_level: data.highestEducation || data.educationLevelName || null,
      degree: data.degreeName || data.degree || null,
      branch: data.stream || data.branchName || data.branch || null,
      stream: data.stream || data.branchName || null,
      graduation_status: data.educationStatus || data.status || null,
      semester: data.currentYear || data.educationStatus || data.semester || null,
      percentage_aggregate: pctAggregate,
      cgpa: cgpaVal,
      target_exam_categories: Array.isArray(data.targetSectors) ? data.targetSectors : [],
      interests: Array.isArray(data.targetSectors) ? data.targetSectors : [],
      career_goal: data.goalName || data.goal || null,
      preferred_language: data.language || null,
    };

    const { data: existingProfile } = await supabaseAdmin
      .from('student_profiles')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let spErr;
    if (existingProfile) {
      const { error } = await supabaseAdmin
        .from('student_profiles')
        .update(liveProfileData)
        .eq('id', existingProfile.id);
      spErr = error;
    } else {
      const { error } = await supabaseAdmin.from('student_profiles').insert([liveProfileData]);
      spErr = error;
    }
    if (spErr) throw spErr;

    // 2. Save Education Details
    if (data.educationLevelId) {
      const { error: eduErr } = await supabaseAdmin.from('user_education').upsert([{
        user_id: userId,
        education_level_id: data.educationLevelId,
        degree_id: data.degreeId || null,
        branch_id: data.branchId || null,
        status: data.status || null,
        semester: data.semester || null
      }], { onConflict: 'user_id, education_level_id' });
      if (eduErr) throw eduErr;
    }

    if (data.scienceCombo) {
      const class12Level = await supabaseAdmin.from('master_education_levels').select('id').eq('name', 'Class 12').single();
      if (class12Level.data) {
        const branchRes = await supabaseAdmin.from('master_branches').select('id, degree_id').eq('name', data.scienceCombo).single();
        if (branchRes.data) {
          await supabaseAdmin.from('user_education').upsert([{
            user_id: userId,
            education_level_id: class12Level.data.id,
            degree_id: branchRes.data.degree_id,
            branch_id: branchRes.data.id
          }], { onConflict: 'user_id, education_level_id' });
        }
      }
    }

    // 3. Save Preferences
    const { error: prefErr } = await supabaseAdmin.from('user_preferences').upsert([{
      user_id: userId,
      study_time: data.studyHours || null,
      preparation_mode: data.mode || null,
      language_preference: data.language || null,
      budget_online: data.budget || null,
      budget_offline: data.collegePreference || null,
      target_year: data.targetYear || null,
      preparation_status: data.preparationStatus || null
    }], { onConflict: 'user_id' });
    if (prefErr) throw prefErr;

    // 3.5. Save Academic Records for Class 10 & 12
    if (data.class10Marks) {
      const class10Level = await supabaseAdmin.from('master_education_levels').select('id').eq('name', 'Class 10').single();
      if (class10Level.data) {
        await supabaseAdmin.from('user_academic_records').upsert([{
          user_id: userId,
          education_level_id: class10Level.data.id,
          score_type: 'Percentage',
          score_value: parseFloat(data.class10Marks)
        }], { onConflict: 'user_id, education_level_id' });
      }
    }
    if (data.class12Marks) {
      const class12Level = await supabaseAdmin.from('master_education_levels').select('id').eq('name', 'Class 12').single();
      if (class12Level.data) {
        await supabaseAdmin.from('user_academic_records').upsert([{
          user_id: userId,
          education_level_id: class12Level.data.id,
          score_type: 'Percentage',
          score_value: parseFloat(data.class12Marks)
        }], { onConflict: 'user_id, education_level_id' });
      }
    }

    // 4. Save Interests Mapping (delete old and insert new)
    if (data.interests && data.interests.length > 0) {
      await supabaseAdmin.from('user_interests_mapping').delete().eq('user_id', userId);
      const interestInserts = data.interests.map((iId: string) => ({ user_id: userId, interest_id: iId }));
      const { error: intErr } = await supabaseAdmin.from('user_interests_mapping').insert(interestInserts);
      if (intErr) throw intErr;
    }

    // 5. Save Career Goals Mapping
    if (data.goalId) {
      await supabaseAdmin.from('user_career_goals_mapping').delete().eq('user_id', userId);
      const { error: goalErr } = await supabaseAdmin.from('user_career_goals_mapping').insert([{
        user_id: userId,
        goal_id: data.goalId,
        is_primary: true
      }]);
      if (goalErr) throw goalErr;
    }

    return true;
  } catch (err: any) {
    console.error('Error saving user profile admin:', err.message || err);
    return false;
  }
}

export async function getUserProfileAdmin(userId: string) {
  try {
    // 0. Verify Session securely
    const cookieStore = await cookies();
    const supabaseAuth = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } }
    );
    const { data: { session } } = await supabaseAuth.auth.getSession();
    if (!session || session.user.id !== userId) {
      console.error('Unauthorized profile read attempt');
      return null;
    }

    const { data: userRecord } = await supabaseAdmin
      .from('users')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle();

    const { data: eduList } = await supabaseAdmin.from('user_education').select('*, master_degrees(name), master_branches(name), master_education_levels(name)').eq('user_id', userId).order('created_at', { ascending: false });
    const eduData = eduList && eduList.length > 0 ? eduList[0] : null;
    const class12Edu = eduList?.find((e: any) => e.master_education_levels?.name === 'Class 12');
    const { data: prefData } = await supabaseAdmin.from('user_preferences').select('*').eq('user_id', userId).maybeSingle();
    const { data: goalsData } = await supabaseAdmin.from('user_career_goals_mapping').select('goal_id, master_career_goals(name)').eq('user_id', userId).eq('is_primary', true).maybeSingle();
    const { data: interestsData } = await supabaseAdmin.from('user_interests_mapping').select('interest_id, master_interests(name)').eq('user_id', userId);
    const { data: academicData } = await supabaseAdmin.from('user_academic_records').select('score_value, master_education_levels(name)').eq('user_id', userId);

    let profile = null;
    const { data: profileList } = await supabaseAdmin
      .from('student_profiles')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    profile = profileList && profileList.length > 0 ? profileList[0] : null;

    if (!profile && !eduData && !prefData) return null;

    const completeness = Math.min(100, Math.round(((eduData ? 40 : 0) + (prefData ? 30 : 0) + (goalsData ? 30 : 0)) || (profile ? 50 : 0)));

    const rawPct = profile?.percentage_aggregate;
    const rawCgpa = profile?.cgpa;
    const inferredScoreType = rawCgpa && Number(rawCgpa) <= 10 ? 'CGPA' : (profile?.score_type || 'Percentage');
    const displayScore = inferredScoreType === 'CGPA' && rawCgpa ? rawCgpa : (rawPct ?? rawCgpa ?? '');

    return {
      fullName: userRecord ? userRecord.full_name : 'Aarav Patel',
      dob: profile?.date_of_birth || '',
      category: profile?.category || 'GENERAL',
      education: profile?.education_level || eduData?.master_education_levels?.name || profile?.highest_qualification || '',
      highestEducation: profile?.education_level || profile?.highest_qualification || eduData?.master_education_levels?.name || '',
      educationLevelId: eduData?.education_level_id || '',
      educationStatus: profile?.graduation_status || profile?.education_status || eduData?.status || 'Completed',
      status: profile?.graduation_status || profile?.education_status || eduData?.status || 'Completed',
      currentYear: profile?.semester || profile?.current_year || eduData?.semester || 'Completed',
      branch: profile?.branch || eduData?.master_branches?.name || profile?.stream || '',
      stream: profile?.stream || profile?.branch || eduData?.master_branches?.name || '',
      branchId: eduData?.branch_id || '',
      degree: profile?.degree || eduData?.master_degrees?.name || profile?.highest_qualification || '',
      degreeId: eduData?.degree_id || '',
      cgpa: displayScore,
      percentage: displayScore,
      scoreType: inferredScoreType,
      targetSectors: (profile?.target_sectors && profile.target_sectors.length > 0)
        ? profile.target_sectors
        : (profile?.target_exam_categories && profile.target_exam_categories.length > 0)
        ? profile.target_exam_categories
        : [],
      interests: interestsData && interestsData.length > 0 ? interestsData.map((i: any) => i.interest_id) : (profile?.target_exam_categories || []),
      interestNames: interestsData && interestsData.length > 0 ? interestsData.map((i: any) => i.master_interests?.name) : (profile?.target_exam_categories || []),
      target_exam_categories: profile?.target_exam_categories || [],
      state: profile?.state || '',
      domicileState: profile?.state || 'All India',
      class10Marks: academicData?.find((a: any) => a.master_education_levels?.name === 'Class 10')?.score_value || null,
      class12Marks: academicData?.find((a: any) => a.master_education_levels?.name === 'Class 12')?.score_value || null,
      scienceCombo: class12Edu?.master_branches?.name || null,
      budget: prefData?.budget_online || null,
      collegePreference: prefData?.budget_offline || null,
      goal: (goalsData as any)?.master_career_goals?.name || profile?.career_goal || 'ISRO Scientist',
      goalId: goalsData?.goal_id || '',
      studyHours: prefData?.study_time || '6-8 Hours',
      language: prefData?.language_preference || 'English',
      mode: prefData?.preparation_mode || 'Online',
      completeness
    };
  } catch (err: any) {
    console.error('Error fetching user profile admin:', err.message || err);
    return null;
  }
}

export async function addOrUpdateExamAdmin(payload: any, id?: string) {
  try {
    const cookieStore = await cookies();
    const supabaseAuth = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } }
    );
    const { data: { session } } = await supabaseAuth.auth.getSession();
    
    // Check if exam_coordinator
    if (!session) {
      throw new Error('Unauthorized');
    }

    // Resolve Category
    let categoryId = null;
    if (payload.category_name) {
      const { data: existingCategory } = await supabaseAdmin
        .from('exam_categories')
        .select('id')
        .eq('name', payload.category_name)
        .maybeSingle();

      if (existingCategory) {
        categoryId = existingCategory.id;
      } else {
        const { data: newCategory, error: catErr } = await supabaseAdmin
          .from('exam_categories')
          .insert([{ 
            name: payload.category_name, 
            slug: payload.category_name.toLowerCase().replace(/[^a-z0-9]/g, '-') 
          }])
          .select('id')
          .single();
        if (!catErr && newCategory) {
          categoryId = newCategory.id;
        }
      }
    }

    const examPayload = {
      name: payload.name,
      short_name: payload.short_name,
      organization: payload.organization,
      application_status: payload.status || 'Active',
      official_website: payload.official_website,
      verification_status: 'VERIFIED',
      ...(categoryId ? { category_id: categoryId } : {})
    };

    let examId = id;

    if (id) {
      const { error } = await supabaseAdmin.from('exams').update(examPayload).eq('id', id);
      if (error) throw error;
    } else {
      const { data, error } = await supabaseAdmin.from('exams').insert([examPayload]).select('id').single();
      if (error) throw error;
      examId = data.id;
    }

    // Upsert Exam Eligibility
    if (examId) {
      const eligibilityPayload = {
        exam_id: examId,
        min_age: payload.minimum_age || 18,
        max_age_general: payload.maximum_age || 30,
        min_education: payload.minimum_education || 'Graduate',
        eligible_streams: payload.eligible_streams || ['All Streams']
      };
      
      const { data: existingEligibility } = await supabaseAdmin.from('exam_eligibility').select('id').eq('exam_id', examId).maybeSingle();
      if (existingEligibility) {
        await supabaseAdmin.from('exam_eligibility').update(eligibilityPayload).eq('exam_id', examId);
      } else {
        await supabaseAdmin.from('exam_eligibility').insert([eligibilityPayload]);
      }
      
      // Upsert Exam Dates
      if (payload.application_start_date || payload.exam_date) {
        const datesPayload = {
          exam_id: examId,
          application_start_date: payload.application_start_date || null,
          application_end_date: payload.application_end_date || null,
          exam_start_date: payload.exam_date || null,
          status: payload.status
        };
        
        const { data: existingDates } = await supabaseAdmin.from('exam_dates').select('id').eq('exam_id', examId).maybeSingle();
        if (existingDates) {
          await supabaseAdmin.from('exam_dates').update(datesPayload).eq('exam_id', examId);
        } else {
          await supabaseAdmin.from('exam_dates').insert([datesPayload]);
        }
      }
    }

    return true;
  } catch (err: any) {
    console.error('Error saving exam admin:', err.message || err);
    throw err;
  }
}

export async function getCurrentUserRole() {
  try {
    const cookieStore = await cookies();
    const supabaseAuth = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } }
    );
    const { data: { session } } = await supabaseAuth.auth.getSession();
    if (!session) return null;

    const email = (session.user.email || '').toLowerCase().trim();
    if (email === 'admin@udanpath.in') return 'admin';
    if (email === 'coordinator@udanpath.in') return 'exam_coordinator';

    const metaRole = session.user.user_metadata?.role;
    if (metaRole === 'admin') return 'admin';
    if (metaRole === 'exam_coordinator' || metaRole === 'coordinator') return 'exam_coordinator';

    const { data: userRow } = await supabaseAdmin.from('users').select('role').eq('id', session.user.id).maybeSingle();
    if (userRow?.role === 'admin') return 'admin';
    if (userRow?.role === 'exam_coordinator' || userRow?.role === 'coordinator') return 'exam_coordinator';

    return userRow?.role || 'student';
  } catch (e) {
    return 'student';
  }
}

export async function fetchDeepExamDetails(examId: string) {
  try {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(examId);

    let query = supabaseAdmin
      .from('exams')
      .select(`
        *,
        category_name:exam_categories(name),
        category_slug:exam_categories(slug),
        exam_eligibility(*),
        exam_dates(*)
      `);

    if (isUUID) {
      query = query.eq('id', examId);
    } else {
      query = query.or(`short_name.ilike.${examId},name.ilike.%${examId}%`);
    }

    const { data: examData, error: examErr } = await query.maybeSingle();

    if (examErr || !examData) return null;

    const realDbId = examData.id;

    // Fetch Deep Ecosystem
    const { data: papers } = await supabaseAdmin.from('exam_papers').select('*').eq('exam_id', realDbId);
    const paperIds = papers?.map(p => p.id) || [];
    
    let subjects: any[] = [];
    if (paperIds.length > 0) {
      const { data: subs } = await supabaseAdmin.from('exam_subjects').select('*').in('paper_id', paperIds);
      subjects = subs || [];
    }
    
    const subjectIds = subjects.map(s => s.id) || [];
    let topics: any[] = [];
    if (subjectIds.length > 0) {
      const { data: tops } = await supabaseAdmin.from('exam_topics').select('*').in('subject_id', subjectIds);
      topics = tops || [];
    }

    const { data: pyqs } = await supabaseAdmin.from('exam_pyqs').select('*').eq('exam_id', realDbId);
    const { data: pdfs } = await supabaseAdmin.from('exam_pdfs').select('*').eq('exam_id', realDbId);
    const { data: courses } = await supabaseAdmin.from('exam_courses').select('*').eq('exam_id', realDbId);
    const { data: coaching } = await supabaseAdmin.from('exam_coaching').select('*').eq('exam_id', realDbId);
    const { data: youtube } = await supabaseAdmin.from('exam_youtube_resources').select('*').eq('exam_id', realDbId);
    const { data: careerPaths } = await supabaseAdmin.from('exam_career_paths').select('*').eq('exam_id', realDbId);

    // Map into expected structures
    const exam = { ...examData, dbId: realDbId };

    return {
      exam,
      live_dates: examData.exam_dates?.[0] || null,
      papers: papers || [],
      subjects,
      topics,
      pyqs: pyqs || [],
      pdfs: pdfs || [],
      courses: courses || [],
      coaching: coaching || [],
      youtube: youtube || [],
      career_paths: careerPaths || []
    };
  } catch (error) {
    console.error('Error in fetchDeepExamDetails:', error);
    return null;
  }
}

// ---------------------------------------------------------------------
// MASTER DATA FETCHING (Bypassing RLS with Admin)
// ---------------------------------------------------------------------

export async function fetchMasterEducationLevels() {
  const { data, error } = await supabaseAdmin.from('master_education_levels').select('*').order('display_order');
  if (error || !data || data.length === 0) {
    if (error) console.error('Error fetching education levels:', error.message || error);
    return DEFAULT_MASTER_EDUCATION_LEVELS;
  }
  return data;
}

export async function fetchMasterStreams(levelId?: string) {
  let query = supabaseAdmin.from('master_streams').select('*');
  if (levelId) query = query.eq('education_level_id', levelId);
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    if (error) console.error('Error fetching streams:', error.message || error);
    return getFallbackStreams(levelId);
  }
  return data;
}

export async function fetchMasterDegrees(levelId?: string) {
  let query = supabaseAdmin.from('master_degrees').select('*');
  if (levelId) query = query.eq('education_level_id', levelId);
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    if (error) console.error('Error fetching degrees:', error.message || error);
    return getFallbackDegrees(levelId);
  }
  return data;
}

export async function fetchMasterBranches(degreeId?: string) {
  let query = supabaseAdmin.from('master_branches').select('*');
  if (degreeId) query = query.eq('degree_id', degreeId);
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    if (error) console.error('Error fetching branches:', error.message || error);
    return getFallbackBranches(degreeId);
  }
  return data;
}

export async function fetchMasterInterests() {
  const { data, error } = await supabaseAdmin.from('master_interests').select('*').order('category');
  if (error || !data || data.length === 0) {
    if (error) console.error('Error fetching interests:', error.message || error);
    return DEFAULT_MASTER_INTERESTS;
  }
  return data;
}

export async function fetchMasterCareerGoals() {
  const { data, error } = await supabaseAdmin.from('master_career_goals').select('*').order('category');
  if (error || !data || data.length === 0) {
    if (error) console.error('Error fetching career goals:', error.message || error);
    return DEFAULT_MASTER_CAREER_GOALS;
  }
  return data;
}

// ---------------------------------------------------------------------
// NOTIFICATIONS MANAGEMENT (Admin)
// ---------------------------------------------------------------------

export async function fetchUserNotificationsAdmin(userId: string) {
  try {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
    if (!isUUID) return [];
    
    const { data, error } = await supabaseAdmin
      .from('user_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (err: any) {
    console.error('Error fetching notifications admin:', err.message || err);
    return [];
  }
}

export async function insertUserNotificationAdmin(userId: string, notification: { type: string; title: string; body: string }) {
  try {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
    if (!isUUID) return null;

    const { data, error } = await supabaseAdmin
      .from('user_notifications')
      .insert([{
        user_id: userId,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        read: false
      }])
      .select()
      .single();
    if (error) throw error;
    return data;
  } catch (err: any) {
    console.error('Error inserting notification admin:', err.message || err);
    return null;
  }
}

export async function markNotificationReadAdmin(userId: string, notificationId?: string) {
  try {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
    if (!isUUID) return false;

    let query = supabaseAdmin
      .from('user_notifications')
      .update({ read: true })
      .eq('user_id', userId);

    if (notificationId) {
      query = query.eq('id', notificationId);
    } else {
      query = query.eq('read', false);
    }

    const { error } = await query;
    if (error) throw error;
    return true;
  } catch (err: any) {
    console.error('Error marking notifications read admin:', err.message || err);
    return false;
  }
}



