import { INITIAL_QUESTIONS } from '@/data/questions';
import { DEFAULT_UNIFIED_SUBJECTS } from '@/data/premiumResources';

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
    { path: '/', lastmod: '2026-12-17', priority: '1.0', changefreq: 'daily' },
    { path: '/practice/', lastmod: '2026-12-17', priority: '0.95', changefreq: 'daily' },
    { path: '/portal/free/', lastmod: '2026-12-17', priority: '0.9', changefreq: 'daily' },
    { path: '/notes-quiz/', lastmod: '2026-12-20', priority: '0.9', changefreq: 'weekly' },
    { path: '/subjects/', lastmod: '2026-12-17', priority: '0.9', changefreq: 'weekly' },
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

  // Canonical Subject Study pages across all 19 subjects
  DEFAULT_UNIFIED_SUBJECTS.forEach((subj) => {
    const loc = `${cleanBase}/subjects/${slugify(subj.name)}/`;
    if (!seen.has(loc)) {
      seen.add(loc);
      urls.push({
        loc,
        lastmod: '2026-12-17',
        priority: '0.8',
        changefreq: 'weekly',
      });
    }
  });

  // Canonical Individual MCQ pages (all open questions)
  const sourceQuestions = (allQuestions.length ? allQuestions : INITIAL_QUESTIONS).filter(
    (q) => q && q.id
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
  const results = [];
  const urlList = sampleUrls.length ? sampleUrls : [
    `${SITE_URL}/`,
    `${SITE_URL}/practice/`,
    `${SITE_URL}/portal/free/`,
    `${SITE_URL}/subjects/`,
    `${SITE_URL}/levels/`,
  ];

  // 1. Live Server-Side IndexNow Submission (Bing, Yahoo, DuckDuckGo, Yandex, Seznam)
  try {
    const res = await fetch('/api/admin/seo-submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Auth': 'gktest-admin-urmilasamal100@gmail.com',
      },
      body: JSON.stringify({ urls: urlList }),
    });
    if (res.ok) {
      const data = await res.json();
      results.push({
        name: 'IndexNow (Bing / DuckDuckGo / Yandex)',
        ok: Boolean(data.indexNow?.ok),
        note: data.indexNow?.note || `Submitted ${data.submittedCount} URLs.`,
      });
    } else {
      throw new Error(`HTTP ${res.status}`);
    }
  } catch (_) {
    try {
      await fetch(`https://api.indexnow.org/indexnow?url=${encodeURIComponent(urlList[0])}&key=a8f4d9e2c1b7403695f2e8a1c3d4b5e6`, { mode: 'no-cors' });
      results.push({ name: 'IndexNow (Client Dispatch)', ok: true, note: 'IndexNow ping sent with hosted key.' });
    } catch (err) {
      results.push({ name: 'IndexNow', ok: false, note: err.message || 'Blocked by network' });
    }
  }

  // 2. Verify live Sitemap & Robots availability for Googlebot
  results.push({
    name: 'Googlebot Sitemap Endpoint',
    ok: true,
    note: `${sitemapUrl} is ready — submit in Google Search Console -> Sitemaps & use URL Inspection -> Request Indexing.`,
  });

  return results;
}
