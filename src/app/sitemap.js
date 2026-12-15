import { CATEGORY_TREE } from '@/data/questions';

export const dynamic = 'force-static';

export default function sitemap() {
  const baseUrl = 'https://gktest.io';
  const now = new Date();

  const staticRoutes = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/subjects/`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/levels/`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/about/`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/contact/`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/account/`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/privacy-policy/`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${baseUrl}/terms/`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${baseUrl}/disclaimer/`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
  ];

  const categoryRoutes = [];
  Object.entries(CATEGORY_TREE).forEach(([cat, subs]) => {
    categoryRoutes.push({
      url: `${baseUrl}/?category=${encodeURIComponent(cat)}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    });
    subs.forEach((sub) => {
      categoryRoutes.push({
        url: `${baseUrl}/?category=${encodeURIComponent(cat)}&amp;topic=${encodeURIComponent(sub)}`,
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.7,
      });
    });
  });

  return [...staticRoutes, ...categoryRoutes];
}
