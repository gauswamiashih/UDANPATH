import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://udanpath.vercel.app';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/auth/sign-in', '/auth/sign-up', '/exams/discover'],
        disallow: ['/api/', '/admin', '/coordinator/', '/exam-coordinator'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
