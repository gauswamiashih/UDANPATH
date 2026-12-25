import type { Exam } from './examsData';

export type EligibilityVerdict = 'Eligible' | 'Conditionally Eligible' | 'Not Eligible';
export type RuleCheckState = 'pass' | 'conditional' | 'fail';

export type EducationLevelKey =
  | '10th'
  | '12th'
  | 'Diploma'
  | 'B.Tech/B.E.'
  | 'Graduation'
  | 'Post-Graduation';

export type EducationStatusKey =
  | 'Completed'
  | 'Pursuing (Final Year)'
  | 'Pursuing (Pre-Final)'
  | 'Pursuing (Earlier Year)';

export interface StudentProfileInput {
  fullName?: string;
  dob?: string;
  age?: number;
  highestEducation?: string;
  education?: string;
  educationLevelName?: string;
  educationStatus?: string;
  status?: string;
  currentYear?: string;
  degree?: string;
  degreeName?: string;
  stream?: string;
  streamName?: string;
  branch?: string;
  branchName?: string;
  scienceCombo?: string;
  percentage?: number | string;
  cgpa?: number | string;
  scoreType?: 'Percentage' | 'CGPA';
  class10Marks?: number | string;
  class12Marks?: number | string;
  category?: string;
  domicileState?: string;
  state?: string;
  targetSectors?: string[];
  interests?: string[];
  interestNames?: string[];
}

export interface EligibilityRuleItem {
  id: 'age' | 'education' | 'stream_percentage' | 'domicile';
  label: string;
  state: RuleCheckState;
  requiredSummary: string;
  studentSummary: string;
  explanation: string;
}

export interface NearMissInsight {
  isNearMiss: boolean;
  projectedEligibleYear?: number;
  headline: string;
  details: string;
}

export interface DetailedEligibilityReport {
  examId: string;
  examName: string;
  verdict: EligibilityVerdict;
  matchScore: number;
  computedAge: number | null;
  effectiveMinAge: number;
  effectiveMaxAge: number;
  ageRelaxationApplied: number;
  rules: EligibilityRuleItem[];
  summaryReason: string;
  nearMiss: NearMissInsight | null;
}

const EDUCATION_RANK: Record<string, number> = {
  '10th': 1,
  'class 10': 1,
  'secondary': 1,
  '12th': 2,
  'class 12': 2,
  'senior secondary': 2,
  'iti': 2,
  'diploma': 2.5,
  'graduation': 3,
  'graduate': 3,
  'undergraduate': 3,
  'b.tech': 3,
  'b.tech/b.e.': 3,
  'b.e.': 3,
  'b.sc': 3,
  'b.com': 3,
  'b.a.': 3,
  'bca': 3,
  'bba': 3,
  'b.pharm': 3,
  'llb': 3,
  'mbbs': 3,
  'post-graduation': 4,
  'post graduate': 4,
  'postgraduation': 4,
  'm.tech': 4,
  'm.e.': 4,
  'm.sc': 4,
  'm.com': 4,
  'm.a.': 4,
  'mba': 4,
  'mca': 4,
  'phd': 5,
};

const DEFAULT_RELAXATION: Record<string, number> = {
  GENERAL: 0,
  EWS: 0,
  OBC: 3,
  SC: 5,
  ST: 5,
  PWD: 10,
};

function norm(value: string | undefined | null): string {
  return (value || '').toLowerCase().trim();
}

function normAlphaNum(value: string | undefined | null): string {
  return (value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Computes exact completed years of age from a YYYY-MM-DD date string.
 */
export function calculateExactAge(
  dob?: string | null,
  referenceDate: Date = new Date()
): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;

  let age = referenceDate.getFullYear() - parsed.getFullYear();
  const monthDiff = referenceDate.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

/**
 * Converts CGPA (<= 10) or Percentage into an effective 0-100 percentage value.
 */
export function resolvePercentageValue(profile: StudentProfileInput): {
  rawDisplay: string;
  percentage: number | null;
} {
  const rawPct = profile.percentage !== undefined && profile.percentage !== '' ? Number(profile.percentage) : NaN;
  const rawCgpa = profile.cgpa !== undefined && profile.cgpa !== '' ? Number(profile.cgpa) : NaN;

  if (!Number.isNaN(rawPct) && rawPct > 0) {
    if (profile.scoreType === 'CGPA' || rawPct <= 10) {
      const converted = Number((rawPct * 9.5).toFixed(1));
      return { rawDisplay: `${rawPct} CGPA (~${converted}%)`, percentage: converted };
    }
    return { rawDisplay: `${rawPct}%`, percentage: rawPct };
  }

  if (!Number.isNaN(rawCgpa) && rawCgpa > 0) {
    if (rawCgpa <= 10) {
      const converted = Number((rawCgpa * 9.5).toFixed(1));
      return { rawDisplay: `${rawCgpa} CGPA (~${converted}%)`, percentage: converted };
    }
    return { rawDisplay: `${rawCgpa}%`, percentage: rawCgpa };
  }

  const class12 = profile.class12Marks !== undefined && profile.class12Marks !== '' ? Number(profile.class12Marks) : NaN;
  if (!Number.isNaN(class12) && class12 > 0) {
    return { rawDisplay: `${class12}% (Class 12)`, percentage: class12 };
  }

  return { rawDisplay: 'Not entered', percentage: null };
}

function resolveEducationRank(profile: StudentProfileInput): {
  rank: number;
  label: string;
  isPursuing: boolean;
  isFinalYear: boolean;
  isPreFinalYear: boolean;
} {
  const rawEdu =
    profile.highestEducation ||
    profile.educationLevelName ||
    profile.education ||
    profile.degreeName ||
    profile.degree ||
    '';
  const rawDeg = profile.degreeName || profile.degree || '';
  const combined = norm(`${rawEdu} ${rawDeg}`);

  let rank = 0;
  for (const [key, val] of Object.entries(EDUCATION_RANK)) {
    if (combined.includes(key)) {
      rank = Math.max(rank, val);
    }
  }
  if (rank === 0 && rawEdu) {
    rank = 3; // Safe default if custom undergraduate string is supplied
  }

  const statusRaw = norm(profile.educationStatus || profile.status || '');
  const yearRaw = norm(profile.currentYear || '');
  const isPursuing =
    statusRaw.includes('pursuing') ||
    statusRaw.includes('studying') ||
    statusRaw.includes('appearing');
  const isPreFinalYear =
    isPursuing &&
    (statusRaw.includes('pre-final') || statusRaw.includes('prefinal') || yearRaw.includes('3rd') || yearRaw.includes('pre'));
  const isFinalYear =
    isPursuing &&
    !isPreFinalYear &&
    (statusRaw.includes('final') ||
      yearRaw.includes('final') ||
      yearRaw.includes('4th') ||
      yearRaw.includes('last') ||
      (rank === 2 && isPursuing));

  const displayLabel = [rawEdu || rawDeg || 'Not specified', statusRaw ? `(${profile.educationStatus || profile.status})` : '']
    .filter(Boolean)
    .join(' ');

  return { rank, label: displayLabel, isPursuing, isFinalYear, isPreFinalYear };
}

function getExamRequiredRank(exam: Exam): {
  requiredRank: number;
  requiredLabel: string;
  allowsFinalYear: boolean;
  allowsPreFinalYear: boolean;
  requiresEngineeringDegree: boolean;
} {
  const levels = (exam.qualification_levels || []).map(norm);
  const degrees = (exam.degrees || exam.eligibilityRules?.degrees || []).map(norm);
  const minQual = norm(exam.minimum_qualification || exam.eligibilityRules?.degree || '');
  const combined = `${levels.join(' ')} ${degrees.join(' ')} ${minQual}`;
  const shortNorm = norm(exam.short_name || exam.code || exam.id);

  let requiredRank = 3; // Graduate default
  let requiredLabel = exam.minimum_qualification || exam.eligibilityRules?.degree || 'Graduation (Any Degree)';

  if (combined.includes('post') || combined.includes('m.tech') || combined.includes('master')) {
    if (!combined.includes('b.tech') && !combined.includes('graduate')) {
      requiredRank = 4;
      requiredLabel = 'Post-Graduation';
    }
  } else if (
    (combined.includes('12th') || combined.includes('class 12') || combined.includes('senior secondary')) &&
    !combined.includes('graduate') &&
    !combined.includes('b.tech')
  ) {
    requiredRank = 2;
    requiredLabel = '12th / Higher Secondary';
  } else if (combined.includes('10th') && !combined.includes('12th') && !combined.includes('graduate')) {
    requiredRank = 1;
    requiredLabel = '10th / Secondary';
  }

  const requiresEngineeringDegree =
    shortNorm.includes('gate') ||
    shortNorm.includes('isro') ||
    (degrees.some((d) => d.includes('b.tech') || d.includes('b.e')) && !exam.accepts_all_degrees && !degrees.some((d) => d.includes('graduate') || d.includes('any')));

  if (requiresEngineeringDegree && requiredRank === 3) {
    requiredLabel = (exam.degrees || exam.eligibilityRules?.degrees || ['B.Tech / B.E.']).slice(0, 3).join(', ');
  }

  const allowsFinalYear =
    typeof (exam as any).allowsFinalYear === 'boolean'
      ? (exam as any).allowsFinalYear
      : !shortNorm.includes('ssc') && !shortNorm.includes('ibps');

  const allowsPreFinalYear =
    typeof (exam as any).allowsPreFinalYear === 'boolean'
      ? (exam as any).allowsPreFinalYear
      : shortNorm.includes('gate');

  return {
    requiredRank,
    requiredLabel,
    allowsFinalYear,
    allowsPreFinalYear,
    requiresEngineeringDegree,
  };
}

function getExamMinPercentage(exam: Exam, category: string): number {
  const cat = category.toUpperCase();
  const reservedOverride = (exam as any).minPercentageReserved;
  if (reservedOverride && ['OBC', 'SC', 'ST', 'PWD'].includes(cat)) {
    if (cat === 'SC' || cat === 'ST' || cat === 'PWD') {
      return Number(reservedOverride.SC_ST ?? exam.minimum_percentage ?? 0);
    }
    if (cat === 'OBC' && reservedOverride.OBC !== undefined) {
      return Number(reservedOverride.OBC);
    }
  }
  return Number(exam.minimum_percentage ?? exam.eligibilityRules?.minPercentage ?? 0);
}

function matchesExamStream(exam: Exam, profile: StudentProfileInput): {
  matches: boolean;
  requiredLabel: string;
  studentLabel: string;
  note: string;
} {
  const branches = exam.eligible_branches || exam.eligibilityRules?.eligibleBranches || ['All Streams'];
  const acceptsAll =
    Boolean(exam.accepts_all_branches) ||
    branches.some((b) => {
      const nb = norm(b);
      return nb.includes('all stream') || nb.includes('any stream') || nb.includes('all discipline');
    });

  const studentStream =
    profile.streamName ||
    profile.stream ||
    profile.branchName ||
    profile.branch ||
    profile.scienceCombo ||
    'Not specified';

  if (acceptsAll) {
    return {
      matches: true,
      requiredLabel: 'All Streams Accepted',
      studentLabel: studentStream,
      note: 'Open to candidates from all academic streams.',
    };
  }

  const normStudent = normAlphaNum(
    `${profile.streamName || ''} ${profile.stream || ''} ${profile.branchName || ''} ${profile.branch || ''} ${profile.degreeName || ''} ${profile.degree || ''} ${profile.scienceCombo || ''}`
  );

  if (!normStudent) {
    return {
      matches: false,
      requiredLabel: branches.slice(0, 3).join(', '),
      studentLabel: 'Missing stream',
      note: `Requires ${branches.slice(0, 3).join(', ')}. Update your stream in Profile.`,
    };
  }

  const shortNorm = norm(exam.short_name || exam.code || exam.id);
  // Special deterministic handling for JEE Main (requires Science PCM/PCMB)
  if (shortNorm.includes('jee')) {
    const isPcm = normStudent.includes('pcm') || (normStudent.includes('science') && !normStudent.includes('pcb')) || normStudent.includes('engineering');
    const isPcbOnly = normStudent.includes('pcb') && !normStudent.includes('pcmb');
    if (isPcbOnly || (!isPcm && !normStudent.includes('math'))) {
      return {
        matches: false,
        requiredLabel: 'Science (PCM)',
        studentLabel: studentStream,
        note: 'JEE Main requires Physics, Chemistry, and Mathematics (PCM).',
      };
    }
    return {
      matches: true,
      requiredLabel: 'Science (PCM)',
      studentLabel: studentStream,
      note: 'Science PCM stream aligns with JEE Main eligibility.',
    };
  }

  // Special deterministic handling for NIMCET (B.Sc / BCA / B.Tech / Engineering / CS / Math / Stats)
  if (shortNorm.includes('nimcet')) {
    const ok =
      normStudent.includes('engineering') ||
      normStudent.includes('computer') ||
      normStudent.includes('btech') ||
      normStudent.includes('be') ||
      normStudent.includes('bca') ||
      normStudent.includes('bsc') ||
      normStudent.includes('science') ||
      normStudent.includes('math') ||
      normStudent.includes('stat');
    return {
      matches: ok,
      requiredLabel: 'B.Sc / BCA / B.Tech (with Maths/Stats)',
      studentLabel: studentStream,
      note: ok
        ? 'Your degree/stream aligns with NIMCET Mathematics/CS requirements.'
        : 'NIMCET requires Graduation with Mathematics or Statistics (e.g., B.Sc, BCA, B.Tech/B.E.).',
    };
  }

  const directMatch = branches.some((b) => {
    const nb = normAlphaNum(b);
    if (!nb) return false;
    if (normStudent.includes(nb) || nb.includes(normStudent)) return true;
    // Domain equivalents
    if (nb.includes('computer') && (normStudent.includes('engineeringcs') || normStudent.includes('cs') || normStudent.includes('it') || normStudent.includes('software') || normStudent.includes('ai') || normStudent.includes('data'))) {
      return true;
    }
    if (nb.includes('science') && (normStudent.includes('pcm') || normStudent.includes('pcb') || normStudent.includes('physics') || normStudent.includes('math'))) {
      return true;
    }
    if (nb.includes('mechanical') && normStudent.includes('mech')) return true;
    if (nb.includes('electronics') && (normStudent.includes('ece') || normStudent.includes('electronic'))) return true;
    if (nb.includes('electrical') && normStudent.includes('elec')) return true;
    return false;
  });

  // Allow general Engineering/CS umbrella match if exam lists engineering branches
  const engBranchListed = branches.some((b) =>
    ['computer', 'mechanical', 'electrical', 'electronics', 'civil', 'chemical'].some((kw) => norm(b).includes(kw))
  );
  const umbrellaEngMatch = engBranchListed && normStudent.includes('engineeringcs');

  const ok = directMatch || umbrellaEngMatch;
  return {
    matches: ok,
    requiredLabel: branches.slice(0, 3).join(', '),
    studentLabel: studentStream,
    note: ok
      ? `Stream "${studentStream}" matches accepted branches.`
      : `Requires ${branches.slice(0, 3).join(', ')}, which does not match "${studentStream}".`,
  };
}

/**
 * Deterministic, rule-based Eligibility Evaluation Engine (Milestone 2).
 * Evaluates Age + Category Relaxation, Education + Pursuing Status,
 * Stream/Percentage Threshold, and Domicile/State rules with transparent
 * pass/fail breakdown and Near-Miss What-If insights.
 */
export function evaluateDetailedEligibility(
  exam: Exam,
  profile: StudentProfileInput,
  referenceDate: Date = new Date()
): DetailedEligibilityReport {
  const currentYear = referenceDate.getFullYear();
  const category = (profile.category || 'GENERAL').toUpperCase();

  // ---------------- 1. AGE & CATEGORY RELAXATION CHECK ----------------
  const computedAge =
    calculateExactAge(profile.dob, referenceDate) ??
    (profile.age !== undefined ? Number(profile.age) : null);

  const minAge = Number(exam.minimum_age ?? exam.eligibilityRules?.minAge ?? 18);
  const baseMaxAge = Number(exam.maximum_age ?? exam.eligibilityRules?.maxAge ?? 32);
  const relaxationMap = exam.age_relaxation || exam.eligibilityRules?.ageRelaxation || DEFAULT_RELAXATION;
  const ageRelaxationApplied =
    category === 'GENERAL' || category === 'EWS'
      ? 0
      : Number(relaxationMap[category] ?? DEFAULT_RELAXATION[category] ?? 0);
  const effectiveMaxAge = baseMaxAge >= 90 ? 99 : baseMaxAge + ageRelaxationApplied;

  let ageRule: EligibilityRuleItem;
  let ageTooYoungYears = 0;

  if (computedAge === null) {
    ageRule = {
      id: 'age',
      label: 'Age & Category Relaxation',
      state: 'conditional',
      requiredSummary: effectiveMaxAge >= 90 ? `${minAge}+ yrs (No upper limit)` : `${minAge}–${effectiveMaxAge} yrs (${category})`,
      studentSummary: 'DOB not set',
      explanation: `Enter your Date of Birth in Student Profile to verify the ${minAge}–${effectiveMaxAge >= 90 ? 'No Limit' : effectiveMaxAge} yrs range.`,
    };
  } else if (computedAge < minAge) {
    ageTooYoungYears = minAge - computedAge;
    ageRule = {
      id: 'age',
      label: 'Age & Category Relaxation',
      state: 'fail',
      requiredSummary: effectiveMaxAge >= 90 ? `${minAge}+ yrs` : `${minAge}–${effectiveMaxAge} yrs (${category})`,
      studentSummary: `${computedAge} yrs`,
      explanation: `Age ${computedAge} yrs is below minimum ${minAge} yrs (needs ${ageTooYoungYears} more year${ageTooYoungYears > 1 ? 's' : ''}).`,
    };
  } else if (effectiveMaxAge < 90 && computedAge > effectiveMaxAge) {
    ageRule = {
      id: 'age',
      label: 'Age & Category Relaxation',
      state: 'fail',
      requiredSummary: `${minAge}–${effectiveMaxAge} yrs (${category}${ageRelaxationApplied > 0 ? ` +${ageRelaxationApplied}y` : ''})`,
      studentSummary: `${computedAge} yrs`,
      explanation: `Age ${computedAge} yrs exceeds ${effectiveMaxAge} yrs upper limit for ${category} (Base ${baseMaxAge} + ${ageRelaxationApplied} yrs relaxation).`,
    };
  } else {
    const rangeTxt = effectiveMaxAge >= 90 ? `${minAge}+ yrs (No upper cap)` : `${minAge}–${effectiveMaxAge} yrs`;
    const relaxNote = ageRelaxationApplied > 0 ? ` (includes +${ageRelaxationApplied} yrs ${category} relaxation)` : '';
    ageRule = {
      id: 'age',
      label: 'Age & Category Relaxation',
      state: 'pass',
      requiredSummary: rangeTxt,
      studentSummary: `${computedAge} yrs (${category})`,
      explanation: `Age ${computedAge} yrs is within ${rangeTxt}${relaxNote}.`,
    };
  }

  // ---------------- 2. EDUCATION & PURSUING STATUS CHECK ----------------
  const stuEdu = resolveEducationRank(profile);
  const examEdu = getExamRequiredRank(exam);
  const shortNorm = norm(exam.short_name || exam.code || exam.id);
  const studentDegNorm = normAlphaNum(`${profile.degreeName || ''} ${profile.degree || ''} ${profile.highestEducation || ''} ${profile.streamName || ''} ${profile.stream || ''}`);

  let eduRule: EligibilityRuleItem;
  let yearsToEduEligibility = 0;

  if (stuEdu.rank === 0) {
    eduRule = {
      id: 'education',
      label: 'Education & Pursuing Status',
      state: 'conditional',
      requiredSummary: examEdu.requiredLabel,
      studentSummary: 'Education missing',
      explanation: `Complete your Education Level in Student Profile to verify against ${examEdu.requiredLabel}.`,
    };
  } else if (stuEdu.rank < examEdu.requiredRank) {
    // Student is below required level (e.g., 10th/12th/Diploma applying for Graduation exam)
    if (stuEdu.rank <= 1) yearsToEduEligibility = examEdu.requiredRank >= 3 ? 5 : 2;
    else if (stuEdu.rank === 2) yearsToEduEligibility = examEdu.requiredRank >= 4 ? 5 : 3;
    else if (stuEdu.rank === 2.5) yearsToEduEligibility = 2; // Diploma lateral entry to B.Tech/Grad ~2-3 yrs
    else yearsToEduEligibility = 2;

    eduRule = {
      id: 'education',
      label: 'Education & Pursuing Status',
      state: 'fail',
      requiredSummary: examEdu.requiredLabel,
      studentSummary: stuEdu.label,
      explanation: `Current qualification (${stuEdu.label}) is below the required ${examEdu.requiredLabel}.`,
    };
  } else if (stuEdu.rank === examEdu.requiredRank) {
    // Same level: check engineering-specific degree restriction & pursuing status
    if (
      examEdu.requiresEngineeringDegree &&
      !studentDegNorm.includes('btech') &&
      !studentDegNorm.includes('be') &&
      !studentDegNorm.includes('engineering') &&
      !studentDegNorm.includes('mca') &&
      !(shortNorm.includes('gate') && (studentDegNorm.includes('msc') || studentDegNorm.includes('bsc')))
    ) {
      eduRule = {
        id: 'education',
        label: 'Education & Pursuing Status',
        state: 'fail',
        requiredSummary: examEdu.requiredLabel,
        studentSummary: stuEdu.label,
        explanation: `${exam.short_name || exam.name} requires ${examEdu.requiredLabel}; your profile lists ${stuEdu.label}.`,
      };
    } else if (!stuEdu.isPursuing) {
      eduRule = {
        id: 'education',
        label: 'Education & Pursuing Status',
        state: 'pass',
        requiredSummary: examEdu.requiredLabel,
        studentSummary: stuEdu.label,
        explanation: `Completed ${stuEdu.label} fully satisfies ${examEdu.requiredLabel}.`,
      };
    } else if (stuEdu.isPreFinalYear && examEdu.allowsPreFinalYear) {
      eduRule = {
        id: 'education',
        label: 'Education & Pursuing Status',
        state: 'pass',
        requiredSummary: `${examEdu.requiredLabel} (3rd/Final Yr Allowed)`,
        studentSummary: stuEdu.label,
        explanation: `Pre-final / 3rd-year pursuing students are officially eligible to appear for ${exam.short_name || exam.name}.`,
      };
    } else if (stuEdu.isFinalYear && examEdu.allowsFinalYear) {
      eduRule = {
        id: 'education',
        label: 'Education & Pursuing Status',
        state: 'conditional',
        requiredSummary: `${examEdu.requiredLabel} (Final Yr Allowed)`,
        studentSummary: stuEdu.label,
        explanation: `Final-year pursuing candidates are conditionally eligible; degree/passing proof is required before final admission/interview.`,
      };
    } else if (stuEdu.isFinalYear && !examEdu.allowsFinalYear) {
      yearsToEduEligibility = 1;
      eduRule = {
        id: 'education',
        label: 'Education & Pursuing Status',
        state: 'fail',
        requiredSummary: `${examEdu.requiredLabel} (Completed Required)`,
        studentSummary: stuEdu.label,
        explanation: `${exam.short_name || exam.name} requires a completed degree by the application cutoff date (pursuing candidates are not eligible until completion).`,
      };
    } else if (stuEdu.isPreFinalYear) {
      // Pre-final (3rd year) pursuing: 1 year to reach Final Year, 2 years to complete degree
      yearsToEduEligibility = examEdu.allowsFinalYear ? 1 : 2;
      eduRule = {
        id: 'education',
        label: 'Education & Pursuing Status',
        state: 'fail',
        requiredSummary: `${examEdu.requiredLabel}${examEdu.allowsFinalYear ? ' (Final Yr+)' : ' (Completed)'}`,
        studentSummary: stuEdu.label,
        explanation: `Currently in pre-final year (${stuEdu.label}); must reach ${examEdu.allowsFinalYear ? 'final year' : 'completed graduation'} to apply.`,
      };
    } else {
      // Pursuing 1st/2nd year (earlier year)
      yearsToEduEligibility = examEdu.allowsPreFinalYear ? 1 : examEdu.allowsFinalYear ? 2 : 3;
      eduRule = {
        id: 'education',
        label: 'Education & Pursuing Status',
        state: 'fail',
        requiredSummary: `${examEdu.requiredLabel}${examEdu.allowsFinalYear ? ' (Final Yr+)' : ' (Completed)'}`,
        studentSummary: stuEdu.label,
        explanation: `Currently in an earlier year (${stuEdu.label}); must reach ${examEdu.allowsFinalYear ? 'final year' : 'completed graduation'} to apply.`,
      };
    }
  } else {
    // Student rank > required rank (e.g., Post-Graduate applying for Graduate or 12th exam)
    eduRule = {
      id: 'education',
      label: 'Education & Pursuing Status',
      state: 'pass',
      requiredSummary: examEdu.requiredLabel,
      studentSummary: stuEdu.label,
      explanation: `Qualification (${stuEdu.label}) exceeds minimum requirement (${examEdu.requiredLabel}).`,
    };
  }

  // ---------------- 3. STREAM & PERCENTAGE THRESHOLD CHECK ----------------
  const streamCheck = matchesExamStream(exam, profile);
  const scoreInfo = resolvePercentageValue(profile);
  const minPct = getExamMinPercentage(exam, category);

  let streamPctState: RuleCheckState = 'pass';
  const notes: string[] = [];

  if (!streamCheck.matches) {
    streamPctState = 'fail';
    notes.push(streamCheck.note);
  } else {
    notes.push(streamCheck.note);
  }

  if (minPct > 0) {
    if (scoreInfo.percentage === null) {
      if (streamPctState === 'pass') streamPctState = 'conditional';
      notes.push(`Minimum ${minPct}% (${category}) required — add your CGPA/% in Profile to confirm.`);
    } else if (scoreInfo.percentage < minPct) {
      streamPctState = 'fail';
      notes.push(`Score ${scoreInfo.rawDisplay} is below the ${minPct}% (${category}) cut-off.`);
    } else {
      notes.push(`Score ${scoreInfo.rawDisplay} clears the ${minPct}% (${category}) minimum threshold.`);
    }
  } else {
    notes.push(scoreInfo.percentage !== null ? `Score ${scoreInfo.rawDisplay} (No minimum % bar).` : 'No minimum percentage bar.');
  }

  const streamPctRule: EligibilityRuleItem = {
    id: 'stream_percentage',
    label: 'Stream & Marks Threshold',
    state: streamPctState,
    requiredSummary: `${streamCheck.requiredLabel} | ${minPct > 0 ? `${minPct}%+ (${category})` : 'Pass Class'}`,
    studentSummary: `${streamCheck.studentLabel} | ${scoreInfo.rawDisplay}`,
    explanation: notes.join(' '),
  };

  // ---------------- 4. DOMICILE / STATE CHECK ----------------
  const eligibleStates = exam.eligible_states || ['All India'];
  const allIndiaExam = eligibleStates.some((s) => norm(s).includes('all india'));
  const studentState = profile.domicileState || profile.state || 'All India';
  let domicileRule: EligibilityRuleItem;

  if (allIndiaExam) {
    domicileRule = {
      id: 'domicile',
      label: 'Domicile & Region',
      state: 'pass',
      requiredSummary: 'All India',
      studentSummary: studentState,
      explanation: `National-level exam open to candidates from ${studentState}.`,
    };
  } else {
    const stateMatch = eligibleStates.some((s) => norm(s) === norm(studentState));
    if (stateMatch) {
      domicileRule = {
        id: 'domicile',
        label: 'Domicile & Region',
        state: 'pass',
        requiredSummary: eligibleStates.join(', '),
        studentSummary: studentState,
        explanation: `Your domicile (${studentState}) qualifies for state-level quota & reservation benefits.`,
      };
    } else {
      domicileRule = {
        id: 'domicile',
        label: 'Domicile & Region',
        state: 'conditional',
        requiredSummary: `${eligibleStates.join(', ')} (State PSC)`,
        studentSummary: studentState,
        explanation: `State PSC exam in ${eligibleStates.join(', ')}: reservation benefits require ${eligibleStates.join('/')} domicile, and regional language proficiency may apply.`,
      };
    }
  }

  const rules = [ageRule, eduRule, streamPctRule, domicileRule];

  // ---------------- 5. FINAL VERDICT & SCORE ----------------
  const hasFail = rules.some((r) => r.state === 'fail');
  const hasConditional = rules.some((r) => r.state === 'conditional');

  const verdict: EligibilityVerdict = hasFail
    ? 'Not Eligible'
    : hasConditional
    ? 'Conditionally Eligible'
    : 'Eligible';

  let matchScore = 0;
  if (verdict !== 'Not Eligible') {
    matchScore = verdict === 'Eligible' ? 75 : 62;
    const studentSectors = (profile.targetSectors || profile.interestNames || profile.interests || []).map(norm);
    const examText = norm(`${exam.domain || ''} ${exam.category_name || ''} ${exam.name} ${exam.short_name}`);
    const sectorHit = studentSectors.some((sec) => {
      if (!sec) return false;
      if (examText.includes(sec)) return true;
      if (sec.includes('engineering') && examText.includes('tech')) return true;
      if (sec.includes('civil') && (examText.includes('upsc') || examText.includes('civil'))) return true;
      if (sec.includes('state psc') && examText.includes('gpsc')) return true;
      if (sec.includes('defence') && (examText.includes('cds') || examText.includes('nda'))) return true;
      if (sec.includes('ssc') && examText.includes('ssc')) return true;
      if (sec.includes('banking') && (examText.includes('ibps') || examText.includes('bank'))) return true;
      return false;
    });
    if (sectorHit) matchScore += 20;
    if (domicileRule.state === 'pass') matchScore += 3;
    matchScore = Math.min(98, matchScore);
  } else {
    // Give partial readiness score only for display ordering if needed, keep 0 for strict eligibility
    const passedRules = rules.filter((r) => r.state === 'pass').length;
    matchScore = passedRules * 15;
  }

  // ---------------- 6. WHAT-IF / NEAR-MISS INSIGHT ----------------
  let nearMiss: NearMissInsight | null = null;
  if (verdict === 'Not Eligible') {
    const failedIds = rules.filter((r) => r.state === 'fail').map((r) => r.id);
    const onlyAgeOrEduFail = failedIds.every((id) => id === 'age' || id === 'education');

    if (onlyAgeOrEduFail && (ageTooYoungYears > 0 || yearsToEduEligibility > 0)) {
      const waitYears = Math.max(ageTooYoungYears, yearsToEduEligibility);
      const projectedYear = currentYear + waitYears;

      const reasons: string[] = [];
      if (ageTooYoungYears > 0) reasons.push(`turn ${minAge}`);
      if (yearsToEduEligibility > 0) {
        reasons.push(examEdu.allowsFinalYear ? `reach final year of ${examEdu.requiredLabel}` : `complete ${examEdu.requiredLabel}`);
      }

      nearMiss = {
        isNearMiss: true,
        projectedEligibleYear: projectedYear,
        headline: `Eligible in ${projectedYear}`,
        details: `What-If Insight: Once you ${reasons.join(' and ')} (around ${projectedYear}), you will satisfy all criteria for ${exam.short_name || exam.name}.`,
      };
    } else if (failedIds.includes('age') && computedAge !== null && effectiveMaxAge < 90 && computedAge > effectiveMaxAge) {
      nearMiss = {
        isNearMiss: false,
        headline: 'Upper Age Limit Crossed',
        details: `You are ${computedAge - effectiveMaxAge} yr(s) above the ${effectiveMaxAge} yrs limit for ${category}. Consider exams with higher/no upper age cap like GATE or State PSC.`,
      };
    } else if (failedIds.includes('stream_percentage')) {
      nearMiss = {
        isNearMiss: false,
        headline: 'Stream or Marks Gap',
        details: streamPctRule.explanation,
      };
    }
  } else if (verdict === 'Conditionally Eligible') {
    const condNotes = rules.filter((r) => r.state === 'conditional').map((r) => r.explanation);
    nearMiss = {
      isNearMiss: true,
      projectedEligibleYear: currentYear,
      headline: 'Provisional / Conditional Eligibility',
      details: condNotes.join(' '),
    };
  }

  const summaryReason =
    verdict === 'Eligible'
      ? `Meets all age (${computedAge} yrs), education (${stuEdu.label}), and stream/marks criteria.`
      : verdict === 'Conditionally Eligible'
      ? rules.find((r) => r.state === 'conditional')?.explanation || 'Conditionally eligible pending final verification.'
      : rules.find((r) => r.state === 'fail')?.explanation || 'Does not meet one or more criteria.';

  return {
    examId: exam.id,
    examName: exam.name,
    verdict,
    matchScore,
    computedAge,
    effectiveMinAge: minAge,
    effectiveMaxAge,
    ageRelaxationApplied,
    rules,
    summaryReason,
    nearMiss,
  };
}
