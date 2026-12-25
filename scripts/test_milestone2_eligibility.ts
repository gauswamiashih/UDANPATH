import assert from 'node:assert/strict';
import { DEFAULT_UNIFIED_EXAMS } from '../lib/examsData';
import {
  evaluateDetailedEligibility,
  calculateExactAge,
  type StudentProfileInput,
} from '../lib/eligibilityChecker';

const REF_DATE = new Date('2026-12-25T00:00:00Z');

function getExam(id: string) {
  const found = DEFAULT_UNIFIED_EXAMS.find((e) => e.id === id || e.slug === id);
  if (!found) throw new Error(`Exam not found: ${id}`);
  return found;
}

// 1. Exact Age Calculation Tests
assert.equal(calculateExactAge('2006-05-10', REF_DATE), 20);
assert.equal(calculateExactAge('2005-12-25', REF_DATE), 21);
assert.equal(calculateExactAge('2005-12-26', REF_DATE), 20);

interface PersonaCase {
  name: string;
  summary: string;
  profile: StudentProfileInput;
  assertions: Array<{
    examId: string;
    expectedVerdict: 'Eligible' | 'Conditionally Eligible' | 'Not Eligible';
    expectedNearMissYear?: number;
  }>;
}

const personas: PersonaCase[] = [
  {
    name: 'Aarav Patel',
    summary: '20 yrs | B.Tech/B.E. Final Year Pursuing | Engineering/CS | 8.4 CGPA | GENERAL | Gujarat',
    profile: {
      fullName: 'Aarav Patel',
      dob: '2006-05-10', // 20 yrs on 2026-12-25
      highestEducation: 'B.Tech/B.E.',
      educationStatus: 'Pursuing (Final Year)',
      stream: 'Engineering/CS',
      cgpa: 8.4,
      scoreType: 'CGPA',
      category: 'GENERAL',
      domicileState: 'Gujarat',
      targetSectors: ['Engineering/Tech', 'Civil Services', 'State PSC'],
    },
    assertions: [
      { examId: 'upsc-cse', expectedVerdict: 'Not Eligible', expectedNearMissYear: 2027 },
      { examId: 'gate-cs', expectedVerdict: 'Conditionally Eligible' },
      { examId: 'gpsc-class-1-2', expectedVerdict: 'Conditionally Eligible' },
      { examId: 'ssc-cgl', expectedVerdict: 'Not Eligible', expectedNearMissYear: 2027 },
      { examId: 'cat-mba', expectedVerdict: 'Conditionally Eligible' },
      { examId: 'nimcet', expectedVerdict: 'Conditionally Eligible' },
    ],
  },
  {
    name: 'Priya Sharma',
    summary: '22 yrs | 12th Completed | Science (PCM) | 84% | GENERAL | Maharashtra',
    profile: {
      fullName: 'Priya Sharma',
      dob: '2004-04-12', // 22 yrs
      highestEducation: '12th',
      educationStatus: 'Completed',
      stream: 'Science (PCM)',
      scienceCombo: 'PCM',
      percentage: 84,
      scoreType: 'Percentage',
      category: 'GENERAL',
      domicileState: 'Maharashtra',
      targetSectors: ['Engineering/Tech'],
    },
    assertions: [
      { examId: 'jee-main', expectedVerdict: 'Eligible' },
      { examId: 'upsc-cse', expectedVerdict: 'Not Eligible', expectedNearMissYear: 2029 },
      { examId: 'gate-cs', expectedVerdict: 'Not Eligible', expectedNearMissYear: 2029 },
    ],
  },
  {
    name: 'Rohan Verma',
    summary: '34 yrs | Graduation Completed | Commerce | 58% | OBC | Uttar Pradesh',
    profile: {
      fullName: 'Rohan Verma',
      dob: '1992-03-20', // 34 yrs -> UPSC OBC max 32+3=35 passes; SSC/IBPS OBC max 30+3=33 fails
      highestEducation: 'Graduation',
      educationStatus: 'Completed',
      degree: 'B.Com',
      stream: 'Commerce',
      percentage: 58,
      scoreType: 'Percentage',
      category: 'OBC',
      domicileState: 'Uttar Pradesh',
      targetSectors: ['Civil Services', 'State PSC', 'Management'],
    },
    assertions: [
      { examId: 'upsc-cse', expectedVerdict: 'Eligible' },
      { examId: 'gpsc-class-1-2', expectedVerdict: 'Conditionally Eligible' },
      { examId: 'ssc-cgl', expectedVerdict: 'Not Eligible' },
      { examId: 'ibps-po', expectedVerdict: 'Not Eligible' },
      { examId: 'cat-mba', expectedVerdict: 'Eligible' },
      { examId: 'nimcet', expectedVerdict: 'Not Eligible' },
    ],
  },
  {
    name: 'Meera Nair',
    summary: '24 yrs | Graduation Completed (B.Sc CS) | Engineering/CS | 56% | SC | Delhi',
    profile: {
      fullName: 'Meera Nair',
      dob: '2002-09-01', // 24 yrs
      highestEducation: 'Graduation',
      educationStatus: 'Completed',
      degree: 'B.Sc',
      stream: 'Engineering/CS',
      percentage: 56,
      scoreType: 'Percentage',
      category: 'SC',
      domicileState: 'Delhi',
      targetSectors: ['Engineering/Tech', 'Civil Services', 'Banking'],
    },
    assertions: [
      { examId: 'nimcet', expectedVerdict: 'Eligible' }, // SC relaxation 55% vs 60%
      { examId: 'cat-mba', expectedVerdict: 'Eligible' },
      { examId: 'upsc-cse', expectedVerdict: 'Eligible' },
      { examId: 'ibps-po', expectedVerdict: 'Eligible' },
      { examId: 'upsc-cds', expectedVerdict: 'Eligible' },
    ],
  },
  {
    name: 'Kabir Joshi',
    summary: '19 yrs | 12th Completed | Science (PCB) | 81% | GENERAL | Gujarat',
    profile: {
      fullName: 'Kabir Joshi',
      dob: '2007-07-15', // 19 yrs
      highestEducation: '12th',
      educationStatus: 'Completed',
      stream: 'Science (PCB)',
      scienceCombo: 'PCB',
      percentage: 81,
      scoreType: 'Percentage',
      category: 'GENERAL',
      domicileState: 'Gujarat',
      targetSectors: ['Engineering/Tech'],
    },
    assertions: [
      { examId: 'jee-main', expectedVerdict: 'Not Eligible' }, // Lacks Maths (PCM)
    ],
  },
  {
    name: 'Ananya Desai',
    summary: '21 yrs | B.Tech/B.E. Pre-Final (3rd Year) | Engineering/CS | 7.8 CGPA | EWS | Gujarat',
    profile: {
      fullName: 'Ananya Desai',
      dob: '2005-02-14', // 21 yrs
      highestEducation: 'B.Tech/B.E.',
      educationStatus: 'Pursuing (Pre-Final)',
      stream: 'Engineering/CS',
      cgpa: 7.8,
      scoreType: 'CGPA',
      category: 'EWS',
      domicileState: 'Gujarat',
      targetSectors: ['Engineering/Tech', 'Civil Services'],
    },
    assertions: [
      { examId: 'gate-cs', expectedVerdict: 'Eligible' }, // 3rd year allowed in GATE
      { examId: 'upsc-cse', expectedVerdict: 'Not Eligible', expectedNearMissYear: 2027 },
      { examId: 'cat-mba', expectedVerdict: 'Not Eligible', expectedNearMissYear: 2027 },
    ],
  },
];

console.log('=== MILESTONE 2 DETERMINISTIC ELIGIBILITY MATRIX ===\n');

for (const persona of personas) {
  console.log(`Persona: ${persona.name} (${persona.summary})`);
  for (const check of persona.assertions) {
    const exam = getExam(check.examId);
    const report = evaluateDetailedEligibility(exam, persona.profile, REF_DATE);
    assert.equal(
      report.verdict,
      check.expectedVerdict,
      `${persona.name} on ${exam.short_name}: expected ${check.expectedVerdict}, got ${report.verdict} (${report.summaryReason})`
    );
    if (check.expectedNearMissYear !== undefined) {
      assert.equal(
        report.nearMiss?.projectedEligibleYear,
        check.expectedNearMissYear,
        `${persona.name} on ${exam.short_name}: expected nearMiss year ${check.expectedNearMissYear}, got ${report.nearMiss?.projectedEligibleYear}`
      );
    }
    console.log(
      `  [PASS] ${exam.short_name}: ${report.verdict} | Age=${report.computedAge} | Summary=${report.summaryReason}${
        report.nearMiss ? ` | Insight="${report.nearMiss.headline}"` : ''
      }`
    );
  }
  console.log('');
}

console.log(`ALL ${personas.reduce((acc, p) => acc + p.assertions.length, 0)} DETERMINISTIC ELIGIBILITY ASSERTIONS PASSED.`);
