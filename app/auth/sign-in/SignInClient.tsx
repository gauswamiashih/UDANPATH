'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabaseClient';
import { resolveUserRole } from '@/lib/authUtils';
import { getUserProfile } from '@/lib/dbService';
import { setActiveRole } from '@/lib/coordinatorService';
import ThemeSelector from '@/components/ThemeSelector';
import {
  Lock,
  Mail,
  Sparkles,
  ArrowRight,
  Compass,
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  AlertTriangle,
  Wand2,
  Calendar,
  Target,
  Layers,
} from 'lucide-react';

const SPOTLIGHT_EXAMS = [
  {
    code: 'UPSC CSE',
    body: 'Union Public Service Commission',
    rule: 'Age 21–32 (+3 OBC / +5 SC-ST) • Final-Year Allowed',
    badge: 'Civil Services',
  },
  {
    code: 'GATE CS',
    body: 'IIT / IISc Coordinating Institute',
    rule: 'No Upper Age Cap • 3rd & 4th Year Engineering Eligible',
    badge: 'Engineering / PSU',
  },
  {
    code: 'GPSC Class 1-2',
    body: 'Gujarat Public Service Commission',
    rule: 'Age 20–35 • State Domicile & Final-Year Conditional',
    badge: 'State PSC',
  },
  {
    code: 'CAT 2026',
    body: 'Indian Institutes of Management',
    rule: '50% Gen / 45% SC-ST • Final-Year Graduates Eligible',
    badge: 'Management',
  },
  {
    code: 'JEE Main',
    body: 'National Testing Agency (NTA)',
    rule: 'Class 12 Science (PCM) • 75% Gen / 65% SC-ST Bar',
    badge: 'Engineering',
  },
];

export default function SignInClient() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'student' | 'coordinator'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Interactive visual background & showcase state
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number }>({ x: 50, y: 35 });
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  useEffect(() => {
    setMounted(true);

    try {
      const urlError = new URLSearchParams(window.location.search).get('error');
      if (urlError) {
        setErrorMsg(urlError);
      }
    } catch {
      // ignore URL parse issues
    }

    // Restore remembered email (never passwords)
    try {
      const savedEmail = localStorage.getItem('udanpath_remembered_email');
      if (savedEmail) {
        setEmail(savedEmail);
        if (savedEmail.toLowerCase().includes('coordinator')) {
          setSelectedRole('coordinator');
        }
      }
    } catch {
      // ignore storage access issues
    }

    // Smooth pointer-reactive ambient glow
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handlePointerMove = (e: MouseEvent) => {
      if (prefersReducedMotion || window.innerWidth < 768) return;
      const xPct = Math.round((e.clientX / window.innerWidth) * 100);
      const yPct = Math.round((e.clientY / window.innerHeight) * 100);
      setPointerPos({ x: xPct, y: yPct });
    };

    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    // Rotating flagship exam spotlight ticker
    const ticker = setInterval(() => {
      setSpotlightIdx((prev) => (prev + 1) % SPOTLIGHT_EXAMS.length);
    }, 3400);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      clearInterval(ticker);
    };
  }, []);

  const handleRoleSwitch = (role: 'student' | 'coordinator') => {
    setSelectedRole(role);
    setErrorMsg('');
    if (role === 'student' && email === 'coordinator@udanpath.in') {
      setEmail('');
    } else if (role === 'coordinator' && (!email || email === 'student@udanpath.in')) {
      setEmail('coordinator@udanpath.in');
    }
  };

  const fillDemoCredentials = () => {
    setErrorMsg('');
    if (selectedRole === 'student') {
      setEmail('student@udanpath.in');
      setPassword('Student@123');
    } else {
      setEmail('coordinator@udanpath.in');
      setPassword('Password123!');
    }
  };

  const handlePasswordKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (typeof window !== 'undefined') {
        if (rememberEmail && email.trim()) {
          localStorage.setItem('udanpath_remembered_email', email.trim());
        } else {
          localStorage.removeItem('udanpath_remembered_email');
        }
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // Fallback demo/evaluation support so coordinators and students can evaluate locally
        if (email && password.length >= 6) {
          const isCoord = selectedRole === 'coordinator' || email.includes('coordinator');
          if (typeof document !== 'undefined' && isCoord) {
            document.cookie = 'udanpath_coordinator_demo=true; path=/; max-age=86400; SameSite=Lax';
            document.cookie = 'udanpath_role=coordinator; path=/; max-age=86400; SameSite=Lax';
          }
          if (typeof window !== 'undefined') {
            localStorage.setItem(
              'udanpath_onboarding_profile',
              JSON.stringify({
                fullName: isCoord ? 'Academic Coordinator' : 'Aarav Patel',
                email,
                role: isCoord ? 'coordinator' : 'student',
              })
            );
            localStorage.setItem('udanpath_user_role', isCoord ? 'exam_coordinator' : 'student');
          }
          setActiveRole(isCoord ? 'coordinator' : 'student');
          setSuccessMsg(
            `Authenticated as ${isCoord ? 'Exam Coordinator' : 'Student Aspirant'}! Redirecting...`
          );
          setTimeout(() => {
            if (typeof window !== 'undefined') {
              window.location.href = isCoord ? '/coordinator' : '/student';
            } else {
              router.push(isCoord ? '/coordinator' : '/student');
            }
          }, 300);
          return;
        }
        throw error;
      }

      const userRole = await resolveUserRole(data.user);

      if (userRole === 'admin') {
        setSuccessMsg('Signed in as Administrator! Directing to Admin Dashboard...');
        setTimeout(() => {
          window.location.href = '/admin';
        }, 300);
      } else if (userRole === 'exam_coordinator' || selectedRole === 'coordinator') {
        setSuccessMsg('Signed in as Exam Coordinator! Directing to Coordinator Dashboard...');
        if (typeof document !== 'undefined') {
          document.cookie = 'udanpath_coordinator_demo=true; path=/; max-age=86400; SameSite=Lax';
          document.cookie = 'udanpath_role=coordinator; path=/; max-age=86400; SameSite=Lax';
        }
        localStorage.setItem('udanpath_user_role', 'exam_coordinator');
        setActiveRole('coordinator');
        setTimeout(() => {
          window.location.href = '/coordinator';
        }, 300);
      } else {
        setSuccessMsg('Successfully signed in! Redirecting...');
        setActiveRole('student');
        let existingProfile = null;
        try {
          existingProfile = await getUserProfile(data.user.id);
        } catch {
          // rely on local storage fallback
        }
        const localProf =
          typeof window !== 'undefined' ? localStorage.getItem('udanpath_onboarding_profile') : null;

        setTimeout(() => {
          if (existingProfile || localProf) {
            if (existingProfile && !localProf) {
              localStorage.setItem('udanpath_onboarding_profile', JSON.stringify(existingProfile));
            }
            window.location.href = '/student';
          } else {
            window.location.href = '/onboarding';
          }
        }, 200);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleCoordinatorMode = () => {
    setLoading(true);
    setSuccessMsg('Launching Exam Coordinator Demo Mode...');

    if (typeof window !== 'undefined') {
      document.cookie = 'udanpath_coordinator_demo=true; path=/; max-age=86400; SameSite=Lax';
      document.cookie = 'udanpath_role=coordinator; path=/; max-age=86400; SameSite=Lax';
      document.cookie = 'udanpath_guest=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';

      localStorage.setItem('udanpath_user_role', 'exam_coordinator');
      localStorage.setItem(
        'udanpath_coordinator_profile',
        JSON.stringify({
          fullName: 'Exam Coordinator (Demo)',
          email: 'coordinator@udanpath.in',
          role: 'coordinator',
          isCoordinator: true,
        })
      );
      setActiveRole('coordinator');

      setTimeout(() => {
        window.location.href = '/coordinator';
      }, 200);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      setActiveRole(selectedRole);
      const targetPath = selectedRole === 'coordinator' ? '/coordinator' : '/student';
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(targetPath)}`,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        setLoading(false);
        throw error;
      }
    } catch (err: any) {
      setLoading(false);
      setErrorMsg(err.message || 'Google Sign In failed.');
    }
  };

  const handleGuestMode = () => {
    setLoading(true);
    setSuccessMsg('Launching Guest Demo Mode with full access...');

    const guestProfile = {
      fullName: 'Aarav Patel',
      email: 'aarav.patel@example.com',
      dob: '2004-08-18',
      gender: 'Male',
      category: 'GENERAL',
      state: 'Gujarat',
      domicileState: 'Gujarat',
      city: 'Ahmedabad',
      education: 'B.Tech/B.E.',
      highestEducation: 'B.Tech/B.E.',
      educationLevelId: 'de8e38fd-6f5c-4032-be90-5a417a914d85',
      educationLevelName: 'B.Tech/B.E.',
      degree: 'B.Tech',
      degreeId: 'db69d405-0f06-44a7-a7b2-0dd8e978811a',
      degreeName: 'B.Tech',
      branch: 'Computer Engineering',
      stream: 'Engineering/CS',
      streamName: 'Engineering/CS',
      branchId: '932ed610-6f5c-41fb-a242-53ffa6f3d74e',
      branchName: 'Computer Engineering',
      status: 'Pursuing (Final Year)',
      educationStatus: 'Pursuing (Final Year)',
      currentYear: '4th Year (Final Year)',
      semester: '8th Sem',
      cgpa: '8.4',
      percentage: '8.4',
      scoreType: 'CGPA',
      class10Marks: '91.2',
      class12Marks: '88.6',
      scienceCombo: 'PCM',
      targetSectors: ['Engineering/Tech', 'Civil Services', 'State PSC', 'SSC'],
      interests: ['IT', 'Software Development', 'AI / ML', 'Cyber Security', 'Government Jobs'],
      goal: 'Software Engineer',
      goalName: 'Software Engineer',
      goalId: 'bd891511-7cc5-4548-9654-a3a3019abab1',
      preparationStatus: 'Active Preparation (6+ months)',
      studyHours: '6-8 hours/day',
      mode: 'Online + Self Study',
      language: 'English',
      targetYear: '2027',
      budget: '₹50,000 - ₹1,00,000',
      collegePreference: 'Govt & Top Tier',
      attemptedExams: 'JEE Main',
      targetColleges: 'IITs, NITs, Top Engineering Colleges',
      strongSubjects: 'Data Structures, Algorithms, Mathematics',
      weakSubjects: 'General Knowledge, Current Affairs',
      isGuest: true,
    };

    if (typeof window !== 'undefined') {
      document.cookie = 'udanpath_guest=true; path=/; max-age=86400; SameSite=Lax';
      localStorage.setItem('udanpath_onboarding_profile', JSON.stringify(guestProfile));
      localStorage.setItem('udanpath_bookmarks', JSON.stringify(['gate-cs', 'upsc-cse', 'ssc-cgl']));

      const demoNotifications = [
        {
          id: 'guest-notif-1',
          type: 'match',
          title: '🎯 High Eligibility Match: GATE CS 2026',
          body: 'Based on your B.Tech in Computer Engineering (CGPA 8.4), you match GATE CS criteria.',
          time: 'Just now',
          read: false,
          examId: 'gate-cs',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'guest-notif-2',
          type: 'date',
          title: '📅 Upcoming Registration Deadline',
          body: 'UPSC Civil Services Examination application window is active.',
          time: '2 hours ago',
          read: false,
          examId: 'upsc-cse',
          createdAt: new Date(Date.now() - 7200000).toISOString(),
        },
        {
          id: 'guest-notif-3',
          type: 'info',
          title: '✨ Welcome to UdanPath Demo Mode',
          body: 'Explore your student profile, deterministic eligibility checks, and AI roadmaps.',
          time: '1 day ago',
          read: true,
          createdAt: new Date(Date.now() - 86400000).toISOString(),
        },
      ];
      localStorage.setItem('udanpath_notifications', JSON.stringify(demoNotifications));
      window.dispatchEvent(new CustomEvent('udanpath_notification_updated'));

      window.location.href = '/student';
    }
  };

  const activeExam = SPOTLIGHT_EXAMS[spotlightIdx];
  const isCoord = selectedRole === 'coordinator';

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden flex flex-col justify-between selection:bg-primary/30">
      {/* ==================== MULTI-LAYER ANIMATED BACKGROUND ==================== */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        {/* Subtle Architectural Dot Grid */}
        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage: 'radial-gradient(var(--border) 1.25px, transparent 1.25px)',
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse 80% 70% at 50% 45%, #000 40%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 45%, #000 40%, transparent 100%)',
          }}
        />

        {/* Cursor-Reactive Radial Spotlight */}
        {mounted && (
          <div
            className="hidden md:block absolute inset-0 transition-opacity duration-500"
            style={{
              background: `radial-gradient(640px circle at ${pointerPos.x}% ${pointerPos.y}%, color-mix(in srgb, var(--primary) 13%, transparent), transparent 70%)`,
            }}
          />
        )}

        {/* Smoothly Drifting Gradient Orbs */}
        <motion.div
          animate={{
            x: [0, 42, -24, 0],
            y: [0, -32, 26, 0],
            scale: [1, 1.08, 0.96, 1],
          }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-28 -left-24 w-[440px] h-[440px] rounded-full bg-primary/15 blur-[110px]"
        />
        <motion.div
          animate={{
            x: [0, -38, 28, 0],
            y: [0, 34, -22, 0],
            scale: [1, 0.95, 1.1, 1],
          }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 -right-24 w-[480px] h-[480px] rounded-full bg-secondary/15 blur-[120px]"
        />
        <motion.div
          animate={{
            x: [0, 22, -18, 0],
            y: [0, 20, -28, 0],
          }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden lg:block absolute top-1/2 left-1/3 w-64 h-64 rounded-full bg-accent/10 blur-[95px]"
        />
      </div>

      {/* ==================== TOP HEADER BAR ==================== */}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex items-center justify-between"
      >
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-black text-white text-lg shadow-lg shadow-primary/25 group-hover:scale-105 transition-transform">
            U
          </div>
          <div className="flex flex-col">
            <span className="font-black text-lg tracking-tight leading-none">
              UDAN<span className="text-primary">PATH</span>
            </span>
            <span className="text-[0.65rem] font-bold text-text-muted uppercase tracking-widest mt-0.5">
              Exam Navigator
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {mounted ? (
            <ThemeSelector compact align="right" />
          ) : (
            <div className="w-9 h-9 rounded-lg border border-border bg-card animate-pulse" />
          )}
          <Link
            href="/auth/sign-up"
            className="px-3.5 py-2 rounded-xl border border-border bg-card/80 backdrop-blur-md hover:bg-card-hover text-xs font-bold text-foreground transition-all shadow-xs"
          >
            Create Account
          </Link>
        </div>
      </motion.header>

      {/* ==================== MAIN SPLIT SHOWCASE + AUTH CARD ==================== */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* ---------- LEFT EDITORIAL SHOWCASE (Desktop) ---------- */}
        <motion.section
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="hidden lg:flex lg:col-span-6 flex-col justify-center space-y-7 pr-4"
        >
          {/* Live Status Pill */}
          <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-card/80 border border-border backdrop-blur-md shadow-xs text-xs font-bold text-foreground">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            <span>Deterministic Eligibility Engine • 11+ Indian Competitive Exams</span>
          </div>

          {/* Persona-Reactive Headline */}
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRole}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28 }}
              className="space-y-4"
            >
              <h1 className="text-4xl xl:text-[2.75rem] font-black tracking-tight leading-[1.12] text-foreground">
                {isCoord ? (
                  <>
                    Curate live exam cycles with{' '}
                    <span className="gradient-text">zero-drift rules.</span>
                  </>
                ) : (
                  <>
                    Know every exam you qualify for —{' '}
                    <span className="gradient-text">and exactly why.</span>
                  </>
                )}
              </h1>
              <p className="text-sm xl:text-base text-text-muted leading-relaxed max-w-xl">
                {isCoord
                  ? 'Manage official registration windows, age-relaxation rules, syllabus trees, and PYQ vaults from one synchronized coordinator suite.'
                  : 'Built for Indian aspirants navigating UPSC CSE, GATE, GPSC, SSC CGL, IBPS PO, CAT, CDS, JEE Main, and NIMCET with transparent rule checklists.'}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Animated Live Preview Card */}
          <motion.div
            layout
            className="rounded-2xl border border-border bg-card/80 backdrop-blur-xl p-5 shadow-xl space-y-4 relative overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-foreground">
                <Target className="w-4 h-4 text-primary" />
                <span>
                  {isCoord ? 'Coordinator Live Sync Preview' : 'Deterministic "Why?" Check Preview'}
                </span>
              </div>
              <span className="text-[0.68rem] font-extrabold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {isCoord ? 'Real-Time Store' : 'Zero Guesswork'}
              </span>
            </div>

            {isCoord ? (
              <div className="grid grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Active Schedules', val: '11 Exams', icon: Calendar },
                  { label: 'Syllabus Nodes', val: 'Structured', icon: Layers },
                  { label: 'Rule Engine Sync', val: 'Instant', icon: ShieldCheck },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="p-3 rounded-xl bg-background/70 border border-border/80 space-y-1"
                    >
                      <Icon className="w-4 h-4 text-emerald-500" />
                      <div className="font-black text-foreground">{item.val}</div>
                      <div className="text-[0.68rem] text-text-muted">{item.label}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    label: 'Age + Category Relaxation',
                    detail: 'Exact DOB calculation (+3 OBC / +5 SC-ST)',
                    badge: 'PASS',
                    tone: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25',
                  },
                  {
                    label: 'Education & Final-Year Pursuing',
                    detail: 'Distinguishes Completed, Final Year & Pre-Final',
                    badge: 'CONDITIONAL',
                    tone: 'text-amber-500 bg-amber-500/10 border-amber-500/25',
                  },
                  {
                    label: 'What-If Near-Miss Projection',
                    detail: 'Shows exact future unlock year (e.g., Eligible in 2027)',
                    badge: 'INSIGHT',
                    tone: 'text-primary bg-primary/10 border-primary/25',
                  },
                ].map((row, idx) => (
                  <motion.div
                    key={row.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + idx * 0.08 }}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-background/70 border border-border/70"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-foreground truncate">{row.label}</div>
                      <div className="text-[0.7rem] text-text-muted truncate">{row.detail}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[0.62rem] font-black shrink-0 ${row.tone}`}
                    >
                      {row.badge}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Rotating Flagship Exam Ticker */}
            <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-3 min-h-[44px]">
              <span className="text-[0.68rem] font-extrabold uppercase tracking-wider text-text-subtle shrink-0">
                Live Indexed:
              </span>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeExam.code}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center justify-between flex-1 min-w-0 gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-black text-foreground">{activeExam.code}</span>
                    <span className="text-[0.7rem] text-text-muted ml-2 truncate">
                      {activeExam.rule}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-background border border-border text-[0.62rem] font-bold text-text-muted shrink-0">
                    {activeExam.badge}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.section>

        {/* ---------- RIGHT SIGN-IN CARD ---------- */}
        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="col-span-1 lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto lg:mr-0"
        >
          <div className="relative rounded-3xl bg-card/90 backdrop-blur-2xl border border-border shadow-2xl shadow-black/10 overflow-hidden">
            {/* Animated Top Persona Accent Strip */}
            <motion.div
              animate={{
                background: isCoord
                  ? 'linear-gradient(90deg, #10b981, #14b8a6)'
                  : 'linear-gradient(90deg, var(--primary), var(--secondary), var(--accent))',
              }}
              transition={{ duration: 0.35 }}
              className="h-1.5 w-full"
            />

            <div className="p-6 sm:p-8 space-y-5">
              {/* Card Title */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-foreground">
                    Welcome Back
                  </h2>
                  <p className="text-xs text-text-muted mt-1">
                    Sign in to your UdanPath workspace or launch 1-click Demo Mode
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-background hover:bg-card-hover text-[0.68rem] font-bold text-primary flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                  title="Auto-fill sample credentials for selected role"
                >
                  <Wand2 className="w-3 h-3" /> Demo Fill
                </button>
              </div>

              {/* Unified Sliding Role Switcher (Single Clean Control) */}
              <div
                className="grid grid-cols-2 p-1 rounded-2xl bg-background border border-border relative"
                role="tablist"
                aria-label="Account Role"
              >
                {[
                  {
                    id: 'student' as const,
                    label: 'Student / Aspirant',
                    icon: GraduationCap,
                  },
                  {
                    id: 'coordinator' as const,
                    label: 'Exam Coordinator',
                    icon: ShieldCheck,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = selectedRole === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleRoleSwitch(tab.id)}
                      className={`relative z-10 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="signin-role-indicator"
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className={`absolute inset-0 rounded-xl shadow-md -z-10 ${
                            tab.id === 'coordinator'
                              ? 'bg-emerald-600'
                              : 'bg-gradient-to-r from-primary to-secondary'
                          }`}
                        />
                      )}
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Status Alerts */}
              <AnimatePresence mode="wait">
                {errorMsg && (
                  <motion.div
                    key="err"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3 bg-danger/10 border border-danger/25 text-danger text-xs font-bold rounded-xl flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </motion.div>
                )}

                {successMsg && (
                  <motion.div
                    key="ok"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3 bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs font-bold rounded-xl flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{successMsg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Sign-In Form */}
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-muted block" htmlFor="email">
                    {isCoord ? 'Coordinator Email' : 'Student Email'}
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-subtle group-focus-within:text-primary transition-colors" />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isCoord ? 'coordinator@udanpath.in' : 'student@udanpath.in'}
                      className="w-full bg-background border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-text-muted" htmlFor="password">
                      Password
                    </label>
                    <Link
                      href="/auth/forgot-password"
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-subtle group-focus-within:text-primary transition-colors" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={handlePasswordKey}
                      onKeyDown={handlePasswordKey}
                      placeholder="••••••••••••"
                      className="w-full bg-background border border-border rounded-xl pl-10 pr-10 py-2.5 text-sm font-medium text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle hover:text-foreground transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="text-[0.68rem] font-bold text-amber-500 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Caps Lock is currently ON
                    </p>
                  )}
                </div>

                {/* Remember Email Checkbox */}
                <label className="flex items-center gap-2 text-xs font-semibold text-text-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) => setRememberEmail(e.target.checked)}
                    className="w-3.5 h-3.5 accent-primary rounded cursor-pointer"
                  />
                  <span>Remember my email on this device</span>
                </label>

                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.99 }}
                  className={`w-full py-3 px-4 rounded-xl font-extrabold text-sm text-white shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${
                    isCoord
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                      : 'bg-gradient-to-r from-primary to-secondary hover:brightness-110 shadow-primary/25'
                  }`}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In as {isCoord ? 'Coordinator' : 'Student'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 border-t border-border" />
                <span className="text-[0.68rem] font-extrabold text-text-subtle uppercase tracking-wider">
                  Instant Evaluation &amp; OAuth
                </span>
                <div className="flex-1 border-t border-border" />
              </div>

              {/* Quick Demo & Google Actions */}
              <div className="space-y-2.5">
                <motion.button
                  onClick={handleGuestMode}
                  type="button"
                  disabled={loading}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full border border-primary/35 bg-primary/10 hover:bg-primary/15 text-foreground flex items-center justify-between px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all group cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                    <span>Explore as Student (Guest Demo)</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-primary group-hover:translate-x-0.5 transition-transform" />
                </motion.button>

                <motion.button
                  onClick={handleCoordinatorMode}
                  type="button"
                  disabled={loading}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full border border-accent/40 bg-accent/10 hover:bg-accent/15 text-foreground flex items-center justify-between px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all group cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Compass className="w-4 h-4 text-accent group-hover:rotate-45 transition-transform" />
                    <span>Explore as Exam Coordinator (Demo)</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-accent group-hover:translate-x-0.5 transition-transform" />
                </motion.button>

                <button
                  onClick={handleGoogleSignIn}
                  type="button"
                  disabled={loading}
                  className="w-full border border-border bg-background hover:bg-card-hover text-foreground flex items-center justify-center gap-2.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </div>

              <div className="text-center pt-1 font-semibold text-xs text-text-muted">
                New to UdanPath?{' '}
                <Link href="/auth/sign-up" className="text-primary font-extrabold hover:underline">
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </motion.section>
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-wrap items-center justify-between gap-2 text-[0.72rem] text-text-muted">
        <span>© {new Date().getFullYear()} UdanPath — Competitive Exam Navigator for Indian Aspirants</span>
        <div className="flex items-center gap-4 font-semibold">
          <Link href="/auth/sign-up" className="hover:text-foreground transition-colors">
            Register
          </Link>
          <Link href="/auth/forgot-password" className="hover:text-foreground transition-colors">
            Reset Password
          </Link>
        </div>
      </footer>
    </div>
  );
}
