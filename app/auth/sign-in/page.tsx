import type { Metadata } from 'next';
import SignInClient from './SignInClient';

export const metadata: Metadata = {
  title: 'Sign In',
  description:
    'Sign in to UdanPath as a Student Aspirant or Exam Coordinator, or launch 1-click Guest Demo to check your competitive exam eligibility for UPSC CSE, GATE, GPSC, SSC CGL, IBPS PO, CAT, CDS & JEE.',
  alternates: {
    canonical: '/auth/sign-in',
  },
  openGraph: {
    title: 'Sign In — UdanPath Exam Navigator',
    description:
      'Access your personalized student eligibility profile, rule-by-rule exam breakdowns, and study roadmaps.',
    url: '/auth/sign-in',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sign In — UdanPath Exam Navigator',
    description:
      'Access your competitive exam eligibility checker and personalized preparation portal.',
  },
};

export default function SignInPage() {
  return <SignInClient />;
}
