'use client';

import React from 'react';
import Link from 'next/link';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  ArrowRight,
  ExternalLink,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react';
import type { Exam } from '@/lib/examsData';
import type { DetailedEligibilityReport } from '@/lib/eligibilityChecker';

interface EligibilityWhyDrawerProps {
  exam: Exam | null;
  report: DetailedEligibilityReport | null;
  onClose: () => void;
}

export default function EligibilityWhyDrawer({
  exam,
  report,
  onClose,
}: EligibilityWhyDrawerProps) {
  if (!exam || !report) return null;

  const badgeColors =
    report.verdict === 'Eligible'
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      : report.verdict === 'Conditionally Eligible'
      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
      : 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Eligibility breakdown for ${exam.name}`}
    >
      <div className="flex-1 cursor-pointer" onClick={onClose} />

      <div className="w-full max-w-lg bg-card border-l border-border h-full overflow-y-auto shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-md border-b border-border px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="text-[0.65rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-background border border-border text-text-muted">
                {exam.conductingAuthority || exam.organization}
              </span>
              <span className={`text-[0.68rem] font-extrabold px-2.5 py-0.5 rounded-full border ${badgeColors}`}>
                {report.verdict}
              </span>
            </div>
            <h2 className="text-lg font-black text-foreground leading-snug">
              Why? — {exam.short_name || exam.name}
            </h2>
            <p className="text-xs text-text-muted mt-0.5 line-clamp-1">{exam.name}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close breakdown drawer"
            className="p-2 rounded-lg border border-border bg-background hover:bg-card-hover text-text-muted hover:text-foreground transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Deterministic Summary */}
          <div className="p-4 rounded-xl border border-border bg-background space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-text-muted flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Deterministic Rule Engine Verdict
              </span>
              {report.verdict !== 'Not Eligible' && (
                <span className="font-extrabold text-primary">{report.matchScore}% Profile Fit</span>
              )}
            </div>
            <p className="text-xs font-medium text-foreground leading-relaxed">
              {report.summaryReason}
            </p>
          </div>

          {/* Rule-by-Rule Visual Checklist */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
              Rule-by-Rule Eligibility Checklist
            </h3>

            {report.rules.map((rule) => {
              const Icon =
                rule.state === 'pass'
                  ? CheckCircle2
                  : rule.state === 'conditional'
                  ? AlertTriangle
                  : XCircle;
              const style =
                rule.state === 'pass'
                  ? 'border-emerald-500/25 bg-emerald-500/5'
                  : rule.state === 'conditional'
                  ? 'border-amber-500/25 bg-amber-500/5'
                  : 'border-red-500/25 bg-red-500/5';
              const iconColor =
                rule.state === 'pass'
                  ? 'text-emerald-500'
                  : rule.state === 'conditional'
                  ? 'text-amber-500'
                  : 'text-red-500';
              const pillLabel =
                rule.state === 'pass' ? 'PASS' : rule.state === 'conditional' ? 'CONDITIONAL' : 'FAIL';

              return (
                <div key={rule.id} className={`p-4 rounded-xl border ${style} space-y-2`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
                      <span className="text-xs font-extrabold text-foreground">{rule.label}</span>
                    </div>
                    <span className={`text-[0.62rem] font-black uppercase tracking-wider ${iconColor}`}>
                      {pillLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[0.72rem] bg-card/80 border border-border/60 rounded-lg p-2.5">
                    <div>
                      <span className="text-text-subtle block text-[0.65rem] uppercase font-bold">Required</span>
                      <span className="font-bold text-foreground">{rule.requiredSummary}</span>
                    </div>
                    <div>
                      <span className="text-text-subtle block text-[0.65rem] uppercase font-bold">Your Profile</span>
                      <span className="font-bold text-foreground">{rule.studentSummary}</span>
                    </div>
                  </div>

                  <p className="text-xs text-text-muted leading-relaxed">{rule.explanation}</p>
                </div>
              );
            })}
          </div>

          {/* What-If / Near-Miss Insight */}
          {report.nearMiss && (
            <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-primary">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>What-If / Near-Miss Insight: {report.nearMiss.headline}</span>
              </div>
              <p className="text-xs text-foreground leading-relaxed">{report.nearMiss.details}</p>
            </div>
          )}
        </div>

        {/* Drawer Footer Actions */}
        <div className="sticky bottom-0 bg-card border-t border-border p-4 flex flex-wrap gap-2.5">
          <Link
            href="/student/profile?edit=true"
            onClick={onClose}
            className="flex-1 btn py-2.5 px-3 text-xs font-bold border border-border bg-background hover:bg-card-hover justify-center flex items-center gap-1.5 rounded-xl"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-primary" /> Edit Student Profile
          </Link>
          <Link
            href={`/student/exams/${exam.slug || exam.id}`}
            onClick={onClose}
            className="flex-1 btn btn-primary py-2.5 px-3 text-xs font-bold justify-center flex items-center gap-1.5 rounded-xl"
          >
            Full Exam Details <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          {exam.officialWebsite && (
            <a
              href={exam.officialWebsite}
              target="_blank"
              rel="noreferrer"
              className="p-2.5 rounded-xl border border-border bg-background hover:bg-card-hover text-text-muted hover:text-foreground transition-colors"
              title="Official Exam Portal"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
