export const dynamic = 'force-static';

export default function robots() {
  return {
    rules: [
      {
        userAgent: 'Googlebot',
        allow: ['/', '/sitemap.xml'],
        disallow: ['/admin/', '/account/', '/api/'],
      },
      {
        userAgent: '*',
        allow: ['/', '/sitemap.xml'],
        disallow: ['/admin/', '/account/', '/api/'],
      },
    ],
    sitemap: 'https://gktest.io/sitemap.xml',
  };
}
