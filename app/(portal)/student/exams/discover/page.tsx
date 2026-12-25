'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { DEFAULT_UNIFIED_EXAMS, Exam } from '@/lib/examsData';
import {
  evaluateDetailedEligibility,
  calculateExactAge,
  type DetailedEligibilityReport,
  type EligibilityVerdict,
} from '@/lib/eligibilityChecker';
import { supabase } from '@/lib/supabaseClient';
import { getExamsFromDb, getUserBookmarks, toggleUserBookmark, getUserProfile } from '@/lib/dbService';
import { notifyExamSaved } from '@/lib/notificationService';
import { getCoordinatorExamUpdates, getMasterExams } from '@/lib/coordinatorService';
import EligibilityWhyDrawer from '@/components/EligibilityWhyDrawer';
import {
  Compass,
  Search,
  SlidersHorizontal,
  Bookmark,
  BookmarkCheck,
  Eye,
  GraduationCap,
  Building2,
  Calendar,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  ExternalLink,
  X,
  BookOpen,
  Layers,
  UserCheck,
  RotateCcw,
} from 'lucide-react';

const SECTOR_OPTIONS = [
  'All',
  'Civil Services',
  'Engineering/Tech',
  'Banking',
  'Defence',
  'State PSC',
  'SSC',
  'Management',
  'PSU & Research',
] as const;

const EDU_LEVEL_OPTIONS = [
  'All',
  '10th',
  '12th',
  'Diploma',
  'B.Tech/B.E.',
  'Graduation',
  'Post-Graduation',
] as const;

const SCOPE_OPTIONS = ['All', 'National', 'State'] as const;

function normalizeExamSector(exam: any): string {
  const text = `${exam.sector || ''} ${exam.domain || ''} ${exam.category_name || ''} ${exam.short_name || ''} ${exam.name || ''}`.toLowerCase();
  if (text.includes('state psc') || text.includes('gpsc')) return 'State PSC';
  if (text.includes('defence') || text.includes('cds') || text.includes('nda')) return 'Defence';
  if (text.includes('ssc')) return 'SSC';
  if (text.includes('civil') || text.includes('upsc')) return 'Civil Services';
  if (text.includes('bank') || text.includes('ibps')) return 'Banking';
  if (text.includes('management') || text.includes('cat')) return 'Management';
  if (text.includes('psu') || text.includes('isro') || text.includes('barc')) return 'PSU & Research';
  if (text.includes('engineering') || text.includes('gate') || text.includes('jee') || text.includes('nimcet')) return 'Engineering/Tech';
  return exam.sector || exam.domain || 'General';
}

function normalizeExamScope(exam: any): 'National' | 'State' {
  if (exam.examLevel === 'State') return 'State';
  const states = exam.eligible_states || [];
  if (states.length > 0 && !states.some((s: string) => s.toLowerCase().includes('all india'))) {
    return 'State';
  }
  return 'National';
}

function matchesEducationFilter(exam: any, filterEdu: string): boolean {
  if (filterEdu === 'All') return true;
  const target = filterEdu.toLowerCase();
  const levels = (exam.qualification_levels || []).map((l: string) => l.toLowerCase());
  const degrees = (exam.degrees || []).map((d: string) => d.toLowerCase());
  const minQual = (exam.minimum_qualification || '').toLowerCase();
  const combined = `${levels.join(' ')} ${degrees.join(' ')} ${minQual}`;

  if (target === '10th') return combined.includes('10th');
  if (target === '12th') return combined.includes('12th') || combined.includes('senior secondary');
  if (target === 'diploma') return combined.includes('diploma') || combined.includes('12th');
  if (target === 'b.tech/b.e.') {
    return combined.includes('b.tech') || combined.includes('b.e') || combined.includes('graduate') || combined.includes('graduation');
  }
  if (target === 'graduation') {
    return combined.includes('graduate') || combined.includes('graduation') || combined.includes('b.tech') || combined.includes('any degree');
  }
  if (target === 'post-graduation') {
    return combined.includes('post') || combined.includes('m.tech') || combined.includes('m.sc') || combined.includes('graduate');
  }
  return true;
}

export default function DiscoverExams() {
  const [profile, setProfile] = useState<any>({
    fullName: 'Aarav Patel',
    dob: '2004-08-18',
    category: 'GENERAL',
    highestEducation: 'B.Tech/B.E.',
    educationStatus: 'Pursuing (Final Year)',
    stream: 'Engineering/CS',
    percentage: '8.4',
    scoreType: 'CGPA',
    domicileState: 'Gujarat',
    targetSectors: ['Engineering/Tech', 'Civil Services', 'State PSC'],
  });

  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState<string>('All');
  const [filterEdu, setFilterEdu] = useState<string>('All');
  const [filterScope, setFilterScope] = useState<string>('All');
  const [onlyEligible, setOnlyEligible] = useState<boolean>(false);
  const [verdictFilter, setVerdictFilter] = useState<'All' | EligibilityVerdict>('All');
  const [sortBy, setSortBy] = useState<'eligibility' | 'name' | 'deadline'>('eligibility');

  // Interactive Drawers / Modals
  const [whyTarget, setWhyTarget] = useState<{ exam: Exam; report: DetailedEligibilityReport } | null>(null);
  const [detailModalExam, setDetailModalExam] = useState<(Exam & { report: DetailedEligibilityReport }) | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // 1. Load exams from DB + local unified store + Milestone 2 defaults
        const [dbExams] = await Promise.all([getExamsFromDb().catch(() => [])]);
        const localMaster = getMasterExams();
        const coordUpdates = getCoordinatorExamUpdates();

        // Merge sources deduplicating by slug/short_name so Milestone 2 seeded exams are always present
        const mergedMap = new Map<string, Exam>();
        for (const ex of DEFAULT_UNIFIED_EXAMS) {
          mergedMap.set((ex.slug || ex.id).toLowerCase(), ex);
        }
        for (const ex of localMaster) {
          const key = (ex.slug || ex.id).toLowerCase();
          const base = mergedMap.get(key);
          mergedMap.set(key, base ? { ...base, ...ex } : ex);
        }
        for (const ex of dbExams || []) {
          const key = (ex.slug || ex.id || '').toLowerCase();
          if (!key) continue;
          const base = mergedMap.get(key);
          // Skip duplicate synthetic DEMO_* rows if canonical entry already exists
          if (key.startsWith('demo-') && mergedMap.has(key.replace('demo-', ''))) {
            continue;
          }
          mergedMap.set(key, base ? { ...ex, ...base, dbId: ex.dbId || base.dbId } : ex);
        }

        const mergedExams = Array.from(mergedMap.values()).map((exam: any) => {
          const update = coordUpdates.find(
            (u: any) =>
              u.examId?.toLowerCase() === exam.id?.toLowerCase() ||
              u.examId?.toLowerCase() === exam.slug?.toLowerCase() ||
              (u.examName && exam.short_name && u.examName.toLowerCase().includes(exam.short_name.toLowerCase()))
          );
          if (!update) return exam;
          return {
            ...exam,
            exam_date: update.examDate || exam.exam_date || exam.examDate,
            examDate: update.examDate || exam.examDate || exam.exam_date,
            application_start_date: update.registrationStartDate || exam.application_start_date || exam.registrationWindow?.startDate,
            application_end_date: update.registrationEndDate || exam.application_end_date || exam.registrationWindow?.endDate,
            admit_card_date: update.admitCardDate || exam.admit_card_date || exam.admitCardDate,
            result_date: update.resultDate || exam.result_date || exam.resultDate,
            application_status: update.status === 'Live' ? 'Active' : update.status || exam.application_status,
            isCoordinatorUpdated: true,
            conductingAuthority: update.conductingBody || exam.conductingAuthority || exam.organization,
            organization: update.conductingBody || exam.organization || exam.conductingAuthority,
          };
        });

        setExams(mergedExams);

        // 2. Load logged-in or Guest student profile
        const {
          data: { session },
        } = await supabase.auth.getSession();

        let loadedProfile: any = null;
        if (session?.user) {
          loadedProfile = await getUserProfile(session.user.id);
        }
        const localProfRaw = localStorage.getItem('udanpath_onboarding_profile');
        const localProf = localProfRaw ? JSON.parse(localProfRaw) : null;

        if (loadedProfile || localProf) {
          setProfile((prev: any) => ({ ...prev, ...(localProf || {}), ...(loadedProfile || {}) }));
        }

        // 3. Load bookmarks
        let bList: string[] = [];
        const savedBookmarks = localStorage.getItem('udanpath_bookmarks');
        if (savedBookmarks) bList = JSON.parse(savedBookmarks);
        if (session?.user) {
          const syncedBookmarks = await getUserBookmarks(session.user.id, mergedExams);
          if (syncedBookmarks && syncedBookmarks.length > 0) {
            bList = syncedBookmarks;
            localStorage.setItem('udanpath_bookmarks', JSON.stringify(bList));
          }
        }
        setBookmarks(bList);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    const handleSync = () => loadData();
    window.addEventListener('udanpath_master_store_updated', handleSync);
    window.addEventListener('udanpath_exams_updated', handleSync);
    window.addEventListener('udanpath_coordinator_data_updated', handleSync);
    window.addEventListener('udanpath_profile_updated', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('udanpath_master_store_updated', handleSync);
      window.removeEventListener('udanpath_exams_updated', handleSync);
      window.removeEventListener('udanpath_coordinator_data_updated', handleSync);
      window.removeEventListener('udanpath_profile_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const toggleBookmark = async (examId: string) => {
    let updated = [...bookmarks];
    if (bookmarks.includes(examId)) {
      updated = bookmarks.filter((id) => id !== examId);
    } else {
      updated = [...bookmarks, examId];
      const target = exams.find((e) => e.id === examId);
      if (target) notifyExamSaved(target);
    }
    setBookmarks(updated);
    localStorage.setItem('udanpath_bookmarks', JSON.stringify(updated));

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      const synced = await toggleUserBookmark(session.user.id, examId, exams);
      if (synced) {
        setBookmarks(synced);
        localStorage.setItem('udanpath_bookmarks', JSON.stringify(synced));
      }
    }
  };

  // Evaluate every exam deterministically against current Student Profile
  const evaluatedExams = useMemo(() => {
    return exams.map((exam) => {
      const report = evaluateDetailedEligibility(exam, profile);
      const sector = normalizeExamSector(exam);
      const scope = normalizeExamScope(exam);
      return {
        ...exam,
        report,
        normalizedSector: sector,
        normalizedScope: scope,
      };
    });
  }, [exams, profile]);

  const counts = useMemo(() => {
    return {
      total: evaluatedExams.length,
      eligible: evaluatedExams.filter((e) => e.report.verdict === 'Eligible').length,
      conditional: evaluatedExams.filter((e) => e.report.verdict === 'Conditionally Eligible').length,
      notEligible: evaluatedExams.filter((e) => e.report.verdict === 'Not Eligible').length,
    };
  }, [evaluatedExams]);

  const filteredExams = useMemo(() => {
    let list = [...evaluatedExams];

    // Search by exam name or conducting body
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((e) => {
        const hay = [
          e.name,
          e.title,
          e.short_name,
          e.code,
          e.conductingAuthority,
          e.organization,
          e.conductingBody,
          e.normalizedSector,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }

    if (selectedSector !== 'All') {
      list = list.filter((e) => e.normalizedSector.toLowerCase() === selectedSector.toLowerCase());
    }

    if (filterEdu !== 'All') {
      list = list.filter((e) => matchesEducationFilter(e, filterEdu));
    }

    if (filterScope !== 'All') {
      list = list.filter((e) => e.normalizedScope === filterScope);
    }

    if (onlyEligible) {
      list = list.filter(
        (e) => e.report.verdict === 'Eligible' || e.report.verdict === 'Conditionally Eligible'
      );
    } else if (verdictFilter !== 'All') {
      list = list.filter((e) => e.report.verdict === verdictFilter);
    }

    if (sortBy === 'eligibility') {
      const rank = (v: EligibilityVerdict) =>
        v === 'Eligible' ? 3 : v === 'Conditionally Eligible' ? 2 : 1;
      list.sort((a, b) => {
        if (rank(b.report.verdict) !== rank(a.report.verdict)) {
          return rank(b.report.verdict) - rank(a.report.verdict);
        }
        return b.report.matchScore - a.report.matchScore;
      });
    } else if (sortBy === 'name') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'deadline') {
      list.sort((a, b) => {
        const da = a.registrationWindow?.endDate || a.application_end_date || '9999-12-31';
        const db = b.registrationWindow?.endDate || b.application_end_date || '9999-12-31';
        return da.localeCompare(db);
      });
    }

    return list;
  }, [evaluatedExams, searchQuery, selectedSector, filterEdu, filterScope, onlyEligible, verdictFilter, sortBy]);

  const studentAge = calculateExactAge(profile?.dob) ?? profile?.age;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSector('All');
    setFilterEdu('All');
    setFilterScope('All');
    setOnlyEligible(false);
    setVerdictFilter('All');
    setSortBy('eligibility');
  };

  return (
    <div className="space-y-6 select-none pb-12">
      {/* Header + Active Profile Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-3 text-foreground">
            <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
              <Compass className="w-6 h-6 text-primary" />
            </div>
            Exam Discovery &amp; Live Eligibility Checker
          </h1>
          <p className="text-xs md:text-sm text-text-muted mt-1.5 max-w-2xl">
            Every exam is evaluated deterministically against your profile (Age, Category Relaxation, Education Status, Stream &amp; Marks). Click <strong>&ldquo;Why?&rdquo;</strong> on any card to inspect the rule checklist.
          </p>
        </div>

        {/* Active Profile Pill */}
        <div className="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-2.5 shadow-xs shrink-0">
          <div className="text-xs">
            <div className="font-extrabold text-foreground flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-primary" />
              <span>{profile.fullName || 'Student'}</span>
              <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[0.65rem] font-black">
                {profile.category || 'GENERAL'}
              </span>
            </div>
            <div className="text-[0.7rem] text-text-muted mt-0.5">
              {studentAge ? `${studentAge} yrs` : 'Age —'} • {profile.highestEducation || profile.education || 'Graduate'} ({profile.educationStatus || profile.status || 'Completed'}) • {profile.domicileState || profile.state || 'All India'}
            </div>
          </div>
          <Link
            href="/student/profile?edit=true"
            className="btn btn-secondary py-1.5 px-3 text-[0.7rem] font-bold shrink-0"
          >
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Live Eligibility Summary Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setOnlyEligible(false);
            setVerdictFilter('All');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            !onlyEligible && verdictFilter === 'All'
              ? 'border-primary bg-primary/5'
              : 'border-border bg-card hover:border-primary/40'
          }`}
        >
          <span className="text-[0.68rem] font-bold uppercase text-text-muted block">Total Exams</span>
          <strong className="text-xl font-black text-foreground">{counts.total}</strong>
        </button>

        <button
          type="button"
          onClick={() => {
            setOnlyEligible(false);
            setVerdictFilter('Eligible');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            verdictFilter === 'Eligible'
              ? 'border-emerald-500 bg-emerald-500/10'
              : 'border-border bg-card hover:border-emerald-500/40'
          }`}
        >
          <span className="text-[0.68rem] font-bold uppercase text-emerald-600 dark:text-emerald-400 block">
            Eligible Now
          </span>
          <strong className="text-xl font-black text-foreground">{counts.eligible}</strong>
        </button>

        <button
          type="button"
          onClick={() => {
            setOnlyEligible(false);
            setVerdictFilter('Conditionally Eligible');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            verdictFilter === 'Conditionally Eligible'
              ? 'border-amber-500 bg-amber-500/10'
              : 'border-border bg-card hover:border-amber-500/40'
          }`}
        >
          <span className="text-[0.68rem] font-bold uppercase text-amber-600 dark:text-amber-400 block">
            Conditionally Eligible
          </span>
          <strong className="text-xl font-black text-foreground">{counts.conditional}</strong>
        </button>

        <button
          type="button"
          onClick={() => {
            setOnlyEligible(false);
            setVerdictFilter('Not Eligible');
          }}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            verdictFilter === 'Not Eligible'
              ? 'border-red-500 bg-red-500/10'
              : 'border-border bg-card hover:border-red-500/40'
          }`}
        >
          <span className="text-[0.68rem] font-bold uppercase text-red-600 dark:text-red-400 block">
            Not Eligible / Future
          </span>
          <strong className="text-xl font-black text-foreground">{counts.notEligible}</strong>
        </button>
      </div>

      {/* Multi-Filter Control Panel */}
      <div className="card bg-card border border-border rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-subtle" />
            <input
              type="text"
              placeholder="Search by exam name or conducting body (e.g. UPSC, GATE, GPSC, NTA, IIM)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>

          {/* Show Only Eligible Exams Toggle */}
          <label className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-border bg-background cursor-pointer hover:border-primary/40 shrink-0">
            <input
              type="checkbox"
              checked={onlyEligible}
              onChange={(e) => {
                setOnlyEligible(e.target.checked);
                if (e.target.checked) setVerdictFilter('All');
              }}
              className="w-4 h-4 accent-primary cursor-pointer"
            />
            <span className="text-xs font-extrabold text-foreground">Show Only Eligible Exams</span>
          </label>
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="space-y-1">
            <label className="text-[0.68rem] font-bold uppercase text-text-muted">Sector / Category</label>
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
            >
              {SECTOR_OPTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  {sec === 'All' ? 'All Sectors' : sec}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[0.68rem] font-bold uppercase text-text-muted">Education Level</label>
            <select
              value={filterEdu}
              onChange={(e) => setFilterEdu(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
            >
              {EDU_LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'All' ? 'All Education Levels' : lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[0.68rem] font-bold uppercase text-text-muted">State / National</label>
            <select
              value={filterScope}
              onChange={(e) => setFilterScope(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
            >
              {SCOPE_OPTIONS.map((sc) => (
                <option key={sc} value={sc}>
                  {sc === 'All' ? 'All (National & State)' : sc === 'National' ? 'National (All India)' : 'State Level (State PSC)'}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[0.68rem] font-bold uppercase text-text-muted">Eligibility Status</label>
            <select
              value={onlyEligible ? 'EligibleGroup' : verdictFilter}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'EligibleGroup') {
                  setOnlyEligible(true);
                  setVerdictFilter('All');
                } else {
                  setOnlyEligible(false);
                  setVerdictFilter(v as any);
                }
              }}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
            >
              <option value="All">All Statuses</option>
              <option value="Eligible">Eligible Only</option>
              <option value="Conditionally Eligible">Conditionally Eligible</option>
              <option value="Not Eligible">Not Eligible</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[0.68rem] font-bold uppercase text-text-muted">Sort Order</label>
            <div className="flex gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
              >
                <option value="eligibility">Eligibility First</option>
                <option value="deadline">Application Cycle</option>
                <option value="name">Exam Name (A–Z)</option>
              </select>
              <button
                type="button"
                onClick={resetFilters}
                title="Reset all filters"
                className="px-2.5 py-2 rounded-xl border border-border bg-background hover:bg-card-hover text-text-muted hover:text-foreground cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="card bg-card border border-border rounded-2xl p-12 text-center text-xs font-semibold text-text-muted">
          Loading competitive exams and running eligibility checks...
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="card bg-card border border-border rounded-2xl p-12 text-center space-y-3">
          <SlidersHorizontal className="w-10 h-10 text-text-subtle mx-auto" />
          <h3 className="text-base font-extrabold text-foreground">No matching exams found</h3>
          <p className="text-xs text-text-muted max-w-md mx-auto">
            Try clearing one or more filters, disabling &ldquo;Show Only Eligible Exams&rdquo;, or updating your Student Profile.
          </p>
          <button onClick={resetFilters} className="btn btn-secondary py-2 px-4 text-xs font-bold cursor-pointer">
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => {
            const { report } = exam;
            const isSaved = bookmarks.includes(exam.id) || (exam.slug && bookmarks.includes(exam.slug));
            const authority = exam.conductingAuthority || exam.organization || 'Exam Board';
            const regStart = exam.registrationWindow?.startDate || exam.application_start_date || 'TBA';
            const regEnd = exam.registrationWindow?.endDate || exam.application_end_date || 'TBA';
            const cycleText = regStart !== 'TBA' ? `${regStart} → ${regEnd}` : exam.application_status || 'Annual Cycle';

            const VerdictIcon =
              report.verdict === 'Eligible'
                ? CheckCircle2
                : report.verdict === 'Conditionally Eligible'
                ? AlertTriangle
                : XCircle;
            const badgeStyle =
              report.verdict === 'Eligible'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : report.verdict === 'Conditionally Eligible'
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                : 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30';

            return (
              <div
                key={exam.id || exam.slug}
                className="card bg-card border border-border rounded-2xl p-5 flex flex-col justify-between hover:border-primary/40 transition-all shadow-xs"
              >
                <div className="space-y-3.5">
                  {/* Top Row: Tags + Live Eligibility Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[0.65rem] font-bold bg-background border border-border text-text-muted">
                        {exam.normalizedSector}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[0.65rem] font-bold bg-background border border-border text-text-muted">
                        {exam.normalizedScope}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[0.68rem] font-extrabold border flex items-center gap-1 shrink-0 ${badgeStyle}`}
                    >
                      <VerdictIcon className="w-3 h-3 shrink-0" />
                      {report.verdict}
                    </span>
                  </div>

                  {/* Title & Conducting Body */}
                  <div>
                    <h3 className="text-base font-black text-foreground leading-snug">
                      {exam.name}
                    </h3>
                    <p className="text-xs font-semibold text-text-muted mt-1 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">{authority}</span>
                    </p>
                  </div>

                  {/* Metadata Grid */}
                  <div className="space-y-1.5 text-xs text-text-muted bg-background/70 border border-border/70 rounded-xl p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-text-subtle" /> Level:
                      </span>
                      <strong className="text-foreground text-right truncate">
                        {exam.normalizedScope} • {(exam.qualification_levels || ['Graduation'])[0]}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-text-subtle" /> Window:
                      </span>
                      <strong className="text-foreground text-right truncate">{cycleText}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-text-subtle" /> Age Cap:
                      </span>
                      <strong className="text-foreground">
                        {report.effectiveMinAge}–{report.effectiveMaxAge >= 90 ? 'No Limit' : `${report.effectiveMaxAge} yrs`}
                      </strong>
                    </div>
                  </div>

                  {/* Deterministic Summary + What-If Pill */}
                  <div className="space-y-2">
                    <p className="text-xs text-text-muted leading-relaxed line-clamp-2">
                      {report.summaryReason}
                    </p>
                    {report.nearMiss && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-primary/5 border border-primary/20 text-[0.7rem] font-bold text-primary flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{report.nearMiss.headline}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-4 mt-4 border-t border-border flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWhyTarget({ exam, report })}
                    className="btn py-2 px-3 rounded-xl border border-border bg-background hover:bg-card-hover text-xs font-extrabold text-foreground flex items-center gap-1.5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-primary" /> Why?
                  </button>

                  <button
                    type="button"
                    onClick={() => setDetailModalExam(exam)}
                    className="flex-1 btn btn-primary py-2 px-3 rounded-xl text-xs font-bold justify-center flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Exam Overview
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBookmark(exam.id || exam.slug)}
                    className="p-2 rounded-xl border border-border bg-background hover:bg-card-hover text-text-muted transition-colors cursor-pointer"
                    title={isSaved ? 'Remove Bookmark' : 'Save Exam'}
                    aria-label={isSaved ? 'Remove Bookmark' : 'Save Exam'}
                  >
                    {isSaved ? (
                      <BookmarkCheck className="w-4 h-4 text-primary" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* "Why?" Rule-by-Rule Breakdown Drawer */}
      <EligibilityWhyDrawer
        exam={whyTarget?.exam || null}
        report={whyTarget?.report || null}
        onClose={() => setWhyTarget(null)}
      />

      {/* Exam Detail Modal (Syllabus Overview, Exam Pattern & Official Links) */}
      {detailModalExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`${detailModalExam.name} details`}
        >
          <div className="bg-card border border-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-card/95 backdrop-blur-md border-b border-border px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <span className="text-[0.65rem] font-extrabold uppercase tracking-wider text-primary">
                  {detailModalExam.conductingAuthority || detailModalExam.organization}
                </span>
                <h2 className="text-lg font-black text-foreground mt-0.5">{detailModalExam.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalExam(null)}
                className="p-2 rounded-lg border border-border bg-background hover:bg-card-hover text-text-muted cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <p className="text-sm text-text-muted leading-relaxed">{detailModalExam.description}</p>

              {/* Quick Pattern */}
              {Array.isArray(detailModalExam.exam_pattern) && detailModalExam.exam_pattern.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-primary" /> Exam Pattern
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {detailModalExam.exam_pattern.map((pat: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-xl bg-background border border-border">
                        <strong className="text-foreground block">{pat.section}</strong>
                        <span className="text-text-muted">
                          {pat.questions} Questions • {pat.marks} Marks • {pat.duration}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Syllabus Overview */}
              {Array.isArray(detailModalExam.syllabusTree) && detailModalExam.syllabusTree.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-primary" /> Syllabus Overview
                  </h3>
                  <div className="space-y-2">
                    {detailModalExam.syllabusTree.map((sub, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-background border border-border space-y-1.5">
                        <strong className="text-foreground block">{sub.subject}</strong>
                        <ul className="list-disc pl-4 space-y-0.5 text-text-muted">
                          {(sub.units || []).map((u, ui) => (
                            <li key={ui}>
                              <span className="font-semibold text-foreground">{u.name}</span>
                              {u.weightage ? ` (${u.weightage})` : ''}: {(u.topics || []).slice(0, 3).join(', ')}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Selection Process & Official Link */}
              <div className="p-4 rounded-xl bg-background border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[0.65rem] font-bold uppercase text-text-subtle block">Official Portal</span>
                  <a
                    href={detailModalExam.officialWebsite || detailModalExam.official_website || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-primary hover:underline flex items-center gap-1 mt-0.5"
                  >
                    {detailModalExam.officialWebsite || detailModalExam.official_website || 'Official Website'}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const ex = detailModalExam;
                      setDetailModalExam(null);
                      setWhyTarget({ exam: ex, report: ex.report });
                    }}
                    className="btn btn-secondary py-2 px-3 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-primary" /> Why? Breakdown
                  </button>
                  <Link
                    href={`/student/exams/${detailModalExam.slug || detailModalExam.id}`}
                    className="btn btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5"
                  >
                    Full Syllabus &amp; PYQs
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
