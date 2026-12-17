import { INITIAL_QUESTIONS } from '@/data/questions';
import { DEFAULT_UNIFIED_SUBJECTS, INITIAL_PREMIUM_QUESTIONS } from '@/data/premiumResources';
import { STATE_AND_EXAM_QUESTIONS } from '@/data/stateAndExamQuestions';
import { slugify } from '@/lib/seoSitemap';

export const dynamic = 'force-static';

export default function sitemap() {
  const baseUrl = 'https://gktest.io';

  // Core public indexable pages (excludes /account/, /admin/, and query filter URLs)
  const staticRoutes = [
    { url: `${baseUrl}/`, lastModified: '2026-12-17', changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/practice/`, lastModified: '2026-12-17', changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/portal/free/`, lastModified: '2026-12-17', changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/subjects/`, lastModified: '2026-12-17', changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/levels/`, lastModified: '2026-12-14', changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/about/`, lastModified: '2026-12-14', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/contact/`, lastModified: '2026-12-14', changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/privacy-policy/`, lastModified: '2026-12-15', changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/terms/`, lastModified: '2026-12-14', changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/disclaimer/`, lastModified: '2026-12-14', changeFrequency: 'yearly', priority: 0.4 },
  ];

  // Clean canonical subject pages for all 19 subjects
  const subjectRoutes = DEFAULT_UNIFIED_SUBJECTS.map((s) => ({
    url: `${baseUrl}/subjects/${slugify(s.name)}/`,
    lastModified: '2026-12-17',
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // Clean canonical individual MCQ pages across all starter & state/exam MCQs
  const allMcqs = [...INITIAL_QUESTIONS, ...INITIAL_PREMIUM_QUESTIONS, ...STATE_AND_EXAM_QUESTIONS];
  const mcqRoutes = allMcqs.map((q) => ({
    url: `${baseUrl}/mcq/${q.id}/`,
    lastModified: q.updatedAt || '2026-12-17',
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...subjectRoutes, ...mcqRoutes];
}
