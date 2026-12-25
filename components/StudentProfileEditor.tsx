'use client';

import React, { useState, useMemo } from 'react';
import {
  User,
  Calendar,
  GraduationCap,
  BookOpen,
  Award,
  ShieldCheck,
  MapPin,
  Target,
  Save,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { calculateExactAge } from '@/lib/eligibilityChecker';

export const EDUCATION_LEVELS = [
  '10th',
  '12th',
  'Diploma',
  'B.Tech/B.E.',
  'Graduation',
  'Post-Graduation',
] as const;

export const EDUCATION_STATUSES = [
  'Completed',
  'Pursuing (Final Year)',
  'Pursuing (Pre-Final)',
  'Pursuing (Earlier Year)',
] as const;

export const ACADEMIC_STREAMS = [
  'Engineering/CS',
  'Science (PCM)',
  'Science (PCB)',
  'Commerce',
  'Arts',
  'Medical',
  'Any',
] as const;

export const RESERVATION_CATEGORIES = [
  { value: 'GENERAL', label: 'General (Unreserved)' },
  { value: 'OBC', label: 'OBC (NCL)' },
  { value: 'SC', label: 'SC' },
  { value: 'ST', label: 'ST' },
  { value: 'EWS', label: 'EWS' },
  { value: 'PWD', label: 'PwD' },
] as const;

export const DOMICILE_STATES = [
  'Gujarat',
  'Maharashtra',
  'Delhi',
  'Karnataka',
  'Rajasthan',
  'Uttar Pradesh',
  'Tamil Nadu',
  'Madhya Pradesh',
  'West Bengal',
  'Telangana',
  'All India',
] as const;

export const TARGET_EXAM_SECTORS = [
  'Civil Services',
  'Engineering/Tech',
  'Banking',
  'Defence',
  'State PSC',
  'SSC',
  'Management',
] as const;

interface StudentProfileEditorProps {
  initialProfile: any;
  onSave: (updated: any) => Promise<void> | void;
  onCancel?: () => void;
  saving?: boolean;
}

export default function StudentProfileEditor({
  initialProfile,
  onSave,
  onCancel,
  saving = false,
}: StudentProfileEditorProps) {
  const initScoreRaw = initialProfile?.percentage ?? initialProfile?.cgpa ?? '';
  const initScoreType: 'Percentage' | 'CGPA' =
    initialProfile?.scoreType === 'CGPA' ||
    (initScoreRaw !== '' && Number(initScoreRaw) > 0 && Number(initScoreRaw) <= 10)
      ? 'CGPA'
      : 'Percentage';

  const [fullName, setFullName] = useState<string>(initialProfile?.fullName || '');
  const [dob, setDob] = useState<string>(initialProfile?.dob || '2004-06-15');
  const [highestEducation, setHighestEducation] = useState<string>(
    initialProfile?.highestEducation || initialProfile?.education || 'B.Tech/B.E.'
  );
  const [educationStatus, setEducationStatus] = useState<string>(
    initialProfile?.educationStatus || initialProfile?.status || 'Pursuing (Final Year)'
  );
  const [stream, setStream] = useState<string>(
    initialProfile?.stream || initialProfile?.branch || 'Engineering/CS'
  );
  const [degreeName, setDegreeName] = useState<string>(
    initialProfile?.degree || initialProfile?.degreeName || ''
  );
  const [scoreType, setScoreType] = useState<'Percentage' | 'CGPA'>(initScoreType);
  const [scoreValue, setScoreValue] = useState<string>(
    initScoreRaw !== '' && initScoreRaw !== null && initScoreRaw !== undefined
      ? String(initScoreRaw)
      : ''
  );
  const [category, setCategory] = useState<string>(
    (initialProfile?.category || 'GENERAL').toUpperCase()
  );
  const [domicileState, setDomicileState] = useState<string>(
    initialProfile?.domicileState || initialProfile?.state || 'Gujarat'
  );
  const [city, setCity] = useState<string>(initialProfile?.city || '');
  const [targetYear, setTargetYear] = useState<string>(
    String(initialProfile?.targetYear || '2027')
  );
  const [targetSectors, setTargetSectors] = useState<string[]>(
    Array.isArray(initialProfile?.targetSectors) && initialProfile.targetSectors.length > 0
      ? initialProfile.targetSectors
      : ['Engineering/Tech', 'Civil Services']
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  const exactAge = useMemo(() => calculateExactAge(dob), [dob]);

  const equivalentPct = useMemo(() => {
    const n = Number(scoreValue);
    if (!scoreValue || Number.isNaN(n) || n <= 0) return null;
    if (scoreType === 'CGPA') {
      return Number((n * 9.5).toFixed(1));
    }
    return n;
  }, [scoreValue, scoreType]);

  const toggleSector = (sector: string) => {
    setTargetSectors((prev) =>
      prev.includes(sector) ? prev.filter((s) => s !== sector) : [...prev, sector]
    );
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter a valid synthetic/test full name (at least 2 characters).';
    }

    if (!dob) {
      nextErrors.dob = 'Date of Birth is required for age eligibility checks.';
    } else if (exactAge === null || exactAge < 13 || exactAge > 65) {
      nextErrors.dob = 'Please enter a valid Date of Birth (age between 13 and 65 years).';
    }

    if (!highestEducation) {
      nextErrors.highestEducation = 'Select your highest education level.';
    }

    if (!educationStatus) {
      nextErrors.educationStatus = 'Select your current year or completion status.';
    }

    if (!stream) {
      nextErrors.stream = 'Select your academic stream.';
    }

    if (!scoreValue.trim()) {
      nextErrors.scoreValue = `Enter your ${scoreType} score.`;
    } else {
      const num = Number(scoreValue);
      if (Number.isNaN(num) || num <= 0) {
        nextErrors.scoreValue = 'Enter a valid positive number.';
      } else if (scoreType === 'CGPA' && num > 10) {
        nextErrors.scoreValue = 'CGPA cannot exceed 10.0.';
      } else if (scoreType === 'Percentage' && num > 100) {
        nextErrors.scoreValue = 'Percentage cannot exceed 100%.';
      }
    }

    if (targetSectors.length === 0) {
      nextErrors.targetSectors = 'Select at least one Target Exam Sector.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const resolvedDegree =
      degreeName.trim() ||
      (highestEducation === 'B.Tech/B.E.'
        ? 'B.Tech'
        : highestEducation === 'Graduation'
        ? 'Graduate'
        : highestEducation);

    const scienceCombo =
      stream === 'Science (PCM)'
        ? 'PCM'
        : stream === 'Science (PCB)'
        ? 'PCB'
        : stream === 'Engineering/CS'
        ? 'PCM'
        : initialProfile?.scienceCombo || '';

    const updated = {
      ...initialProfile,
      fullName: fullName.trim(),
      dob,
      age: exactAge,
      highestEducation,
      education: highestEducation,
      educationLevelName: highestEducation,
      educationStatus,
      status: educationStatus,
      currentYear: educationStatus,
      stream,
      streamName: stream,
      branch: stream,
      branchName: stream,
      degree: resolvedDegree,
      degreeName: resolvedDegree,
      scienceCombo,
      scoreType,
      cgpa: scoreValue,
      percentage: scoreValue,
      category,
      state: domicileState,
      domicileState,
      city: city.trim(),
      targetYear,
      targetSectors,
      interestNames: targetSectors,
      updatedAt: new Date().toISOString(),
    };

    await onSave(updated);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="card bg-card border border-border rounded-2xl p-6 md:p-8 shadow-sm space-y-6"
      noValidate
    >
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="text-lg font-black text-foreground flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Student Profile & Eligibility Credentials
          </h2>
          <p className="text-xs text-text-muted mt-1">
            Changes update your deterministic exam eligibility and &ldquo;Why?&rdquo; rule breakdowns immediately. Use synthetic test names only.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-lg border border-border bg-background hover:bg-card-hover text-text-muted hover:text-foreground transition-colors cursor-pointer"
            aria-label="Close editor"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Row 1: Name & DOB with Live Age Calculation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-primary" /> Full Name (Synthetic / Test Name) *
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., Aarav Patel"
            className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
          />
          {errors.fullName && (
            <p className="text-[0.72rem] font-semibold text-danger flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.fullName}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" /> Date of Birth *
            </label>
            {exactAge !== null && (
              <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-[0.7rem] font-extrabold">
                Exact Age: {exactAge} yrs
              </span>
            )}
          </div>
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
          />
          {errors.dob && (
            <p className="text-[0.72rem] font-semibold text-danger flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.dob}
            </p>
          )}
        </div>
      </div>

      {/* Row 2: Education Level & Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-primary" /> Highest Education Level *
          </label>
          <select
            value={highestEducation}
            onChange={(e) => setHighestEducation(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
          >
            {EDUCATION_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
          {errors.highestEducation && (
            <p className="text-[0.72rem] font-semibold text-danger">{errors.highestEducation}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Current Year / Status *
          </label>
          <select
            value={educationStatus}
            onChange={(e) => setEducationStatus(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
          >
            {EDUCATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {errors.educationStatus && (
            <p className="text-[0.72rem] font-semibold text-danger">{errors.educationStatus}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-primary" /> Academic Stream *
          </label>
          <select
            value={stream}
            onChange={(e) => setStream(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
          >
            {ACADEMIC_STREAMS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {errors.stream && (
            <p className="text-[0.72rem] font-semibold text-danger">{errors.stream}</p>
          )}
        </div>
      </div>

      {/* Row 3: Degree Note, Percentage/CGPA, Category */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-primary" /> Percentage / CGPA *
          </label>
          <div className="flex gap-2">
            <select
              value={scoreType}
              onChange={(e) => setScoreType(e.target.value as 'Percentage' | 'CGPA')}
              aria-label="Score type"
              className="bg-background border border-border rounded-xl px-3 py-2.5 text-xs font-bold focus:outline-none focus:border-primary shrink-0"
            >
              <option value="Percentage">%</option>
              <option value="CGPA">CGPA</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="0"
              max={scoreType === 'CGPA' ? '10' : '100'}
              value={scoreValue}
              onChange={(e) => setScoreValue(e.target.value)}
              placeholder={scoreType === 'CGPA' ? 'e.g. 8.4' : 'e.g. 78.5'}
              className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
            />
          </div>
          {equivalentPct !== null && scoreType === 'CGPA' && (
            <p className="text-[0.68rem] text-text-muted font-medium">
              Converted equivalent: ~{equivalentPct}% (9.5× scale)
            </p>
          )}
          {errors.scoreValue && (
            <p className="text-[0.72rem] font-semibold text-danger flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.scoreValue}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Category *
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
          >
            {RESERVATION_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
          <p className="text-[0.68rem] text-text-muted">
            Strictly used for official exam age-relaxation &amp; cut-off logic.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-primary" /> Domicile State *
          </label>
          <select
            value={domicileState}
            onChange={(e) => setDomicileState(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-primary"
          >
            {DOMICILE_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 4: Optional Specific Degree / City / Target Year */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-text-muted">Specific Degree (Optional)</label>
          <input
            type="text"
            value={degreeName}
            onChange={(e) => setDegreeName(e.target.value)}
            placeholder="e.g., B.Tech Computer Engg, BCA, B.Sc"
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-text-muted">City (Optional)</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., Ahmedabad, Pune"
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-text-muted">Target Exam Year</label>
          <select
            value={targetYear}
            onChange={(e) => setTargetYear(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-primary"
          >
            {['2026', '2027', '2028', '2029'].map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 5: Target Exam Sectors */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-primary" /> Target Exam Sectors *
        </label>
        <div className="flex flex-wrap gap-2">
          {TARGET_EXAM_SECTORS.map((sector) => {
            const active = targetSectors.includes(sector);
            return (
              <button
                key={sector}
                type="button"
                onClick={() => toggleSector(sector)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-background text-text-muted border-border hover:border-primary/40 hover:text-foreground'
                }`}
              >
                {active ? '✓ ' : '+ '}
                {sector}
              </button>
            );
          })}
        </div>
        {errors.targetSectors && (
          <p className="text-[0.72rem] font-semibold text-danger flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.targetSectors}
          </p>
        )}
      </div>

      {/* Submit Bar */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="btn btn-secondary py-2.5 px-5 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary py-2.5 px-6 text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Profile...' : 'Save & Recalculate Eligibility'}
        </button>
      </div>
    </form>
  );
}
