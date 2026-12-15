import { INITIAL_QUESTIONS, MAIN_CATEGORIES } from '@/data/questions';
import { slugify } from '@/lib/seoSitemap';

export const dynamic = 'force-static';

export default function sitemap() {
  const baseUrl = 'https://gktest.io';

  // Core public indexable pages (excludes /account/, /admin/, and query filter URLs)
  const staticRoutes = [
    { url: `${baseUrl}/`, lastModified: '2026-12-15', changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/portal/free/`, lastModified: '2026-12-15', changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/portal/premium/`, lastModified: '2026-12-15', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/subjects/`, lastModified: '2026-12-15', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/levels/`, lastModified: '2026-12-14', changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/about/`, lastModified: '2026-12-14', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/contact/`, lastModified: '2026-12-14', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/privacy-policy/`, lastModified: '2026-12-15', changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/terms/`, lastModified: '2026-12-14', changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/disclaimer/`, lastModified: '2026-12-14', changeFrequency: 'yearly', priority: 0.4 },
  ];

  // Clean canonical subject pages (no query strings)
  const subjectRoutes = MAIN_CATEGORIES.map((cat) => ({
    url: `${baseUrl}/subjects/${slugify(cat)}/`,
    lastModified: cat === 'Current Affairs' || cat === 'Languages & Literature' ? '2026-12-15' : '2026-12-14',
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // Clean canonical individual MCQ / Study pages with per-item accurate lastmod
  const mcqRoutes = INITIAL_QUESTIONS.map((q) => ({
    url: `${baseUrl}/mcq/${q.id}/`,
    lastModified: q.updatedAt || '2026-12-14',
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...subjectRoutes, ...mcqRoutes];
}
