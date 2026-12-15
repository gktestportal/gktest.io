import { INITIAL_QUESTIONS, MAIN_CATEGORIES } from '@/data/questions';

export const SITE_URL = 'https://gktest.io';

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function collectSiteUrls(allQuestions = INITIAL_QUESTIONS, baseUrl = SITE_URL) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const staticPaths = [
    { path: '/', lastmod: '2026-12-15', priority: '1.0', changefreq: 'daily' },
    { path: '/portal/free/', lastmod: '2026-12-15', priority: '0.9', changefreq: 'daily' },
    { path: '/portal/premium/', lastmod: '2026-12-15', priority: '0.9', changefreq: 'weekly' },
    { path: '/subjects/', lastmod: '2026-12-15', priority: '0.9', changefreq: 'weekly' },
    { path: '/levels/', lastmod: '2026-12-14', priority: '0.8', changefreq: 'weekly' },
    { path: '/about/', lastmod: '2026-12-14', priority: '0.7', changefreq: 'monthly' },
    { path: '/contact/', lastmod: '2026-12-14', priority: '0.7', changefreq: 'monthly' },
    { path: '/privacy-policy/', lastmod: '2026-12-15', priority: '0.4', changefreq: 'yearly' },
    { path: '/terms/', lastmod: '2026-12-14', priority: '0.4', changefreq: 'yearly' },
    { path: '/disclaimer/', lastmod: '2026-12-14', priority: '0.4', changefreq: 'yearly' },
  ];

  const urls = staticPaths.map((item) => ({
    loc: `${cleanBase}${item.path}`,
    lastmod: item.lastmod,
    priority: item.priority,
    changefreq: item.changefreq,
  }));

  const seen = new Set(urls.map((u) => u.loc));

  // Canonical Subject Study pages (no homepage filter query URLs)
  MAIN_CATEGORIES.forEach((cat) => {
    const loc = `${cleanBase}/subjects/${slugify(cat)}/`;
    if (!seen.has(loc)) {
      seen.add(loc);
      urls.push({
        loc,
        lastmod: cat === 'Current Affairs' || cat === 'Languages & Literature' ? '2026-12-15' : '2026-12-14',
        priority: '0.8',
        changefreq: 'weekly',
      });
    }
  });

  // Canonical Individual MCQ / Current Affairs pages (public Free questions only)
  const sourceQuestions = (allQuestions.length ? allQuestions : INITIAL_QUESTIONS).filter(
    (q) => q && q.id && q.accessTier !== 'premium'
  );
  sourceQuestions.forEach((q) => {
    if (!q?.id) return;
    const loc = `${cleanBase}/mcq/${encodeURIComponent(q.id)}/`;
    if (!seen.has(loc)) {
      seen.add(loc);
      const dt = q.updatedAt || q.createdAt || '2026-12-14';
      const lastmod = String(dt).slice(0, 10);
      urls.push({
        loc,
        lastmod,
        priority: '0.7',
        changefreq: 'monthly',
      });
    }
  });

  return urls;
}

export function buildSitemapXml(allQuestions = INITIAL_QUESTIONS, baseUrl = SITE_URL) {
  const urls = collectSiteUrls(allQuestions, baseUrl);
  const body = urls
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

export async function pingSearchEngines(sitemapUrl = `${SITE_URL}/sitemap.xml`, sampleUrls = []) {
  const encoded = encodeURIComponent(sitemapUrl);
  const targets = [
    { name: 'Google Sitemap Ping', url: `https://www.google.com/ping?sitemap=${encoded}` },
    { name: 'Bing Sitemap Ping', url: `https://www.bing.com/ping?sitemap=${encoded}` },
    { name: 'IndexNow (Bing/Yandex/Seznam)', url: `https://api.indexnow.org/indexnow?url=${encodeURIComponent(sampleUrls[0] || SITE_URL)}` },
  ];

  const results = [];
  for (const t of targets) {
    try {
      await fetch(t.url, { mode: 'no-cors' });
      results.push({ name: t.name, ok: true, url: t.url, note: 'Ping dispatched' });
    } catch (err) {
      results.push({ name: t.name, ok: false, url: t.url, note: err.message || 'Blocked by network' });
    }
  }
  return results;
}
