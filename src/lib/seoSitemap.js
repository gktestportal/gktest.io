import { CATEGORY_TREE } from '@/data/questions';

export const SITE_URL = 'https://gktest.io';

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function collectSiteUrls(allQuestions = [], baseUrl = SITE_URL) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const staticPaths = [
    { path: '/', priority: '1.0', changefreq: 'daily' },
    { path: '/subjects/', priority: '0.9', changefreq: 'weekly' },
    { path: '/levels/', priority: '0.9', changefreq: 'weekly' },
    { path: '/about/', priority: '0.8', changefreq: 'monthly' },
    { path: '/contact/', priority: '0.8', changefreq: 'monthly' },
    { path: '/account/', priority: '0.7', changefreq: 'monthly' },
    { path: '/privacy-policy/', priority: '0.5', changefreq: 'yearly' },
    { path: '/terms/', priority: '0.5', changefreq: 'yearly' },
    { path: '/disclaimer/', priority: '0.5', changefreq: 'yearly' },
  ];

  const urls = staticPaths.map((item) => ({
    loc: `${cleanBase}${item.path}`,
    priority: item.priority,
    changefreq: item.changefreq,
  }));

  const seen = new Set(urls.map((u) => u.loc));

  // Add Main Category & Sub-Category SEO links
  Object.entries(CATEGORY_TREE).forEach(([cat, subs]) => {
    const catUrl = `${cleanBase}/?category=${encodeURIComponent(cat)}`;
    if (!seen.has(catUrl)) {
      seen.add(catUrl);
      urls.push({ loc: catUrl, priority: '0.8', changefreq: 'daily' });
    }
    subs.forEach((sub) => {
      const subUrl = `${cleanBase}/?category=${encodeURIComponent(cat)}&amp;topic=${encodeURIComponent(sub)}`;
      if (!seen.has(subUrl)) {
        seen.add(subUrl);
        urls.push({ loc: subUrl, priority: '0.7', changefreq: 'daily' });
      }
    });
  });

  // Add links for generated/custom questions
  allQuestions.forEach((q) => {
    const cat = q.mainCategory || 'General Knowledge';
    const sub = q.subCategory || q.subject || 'Static GK';
    const qUrl = `${cleanBase}/?category=${encodeURIComponent(cat)}&amp;topic=${encodeURIComponent(sub)}&amp;q=${encodeURIComponent(slugify(q.question).slice(0, 48))}`;
    if (!seen.has(qUrl)) {
      seen.add(qUrl);
      urls.push({ loc: qUrl, priority: '0.6', changefreq: 'weekly' });
    }
  });

  return urls;
}

export function buildSitemapXml(allQuestions = [], baseUrl = SITE_URL) {
  const today = new Date().toISOString().split('T')[0];
  const urls = collectSiteUrls(allQuestions, baseUrl);
  const body = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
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
