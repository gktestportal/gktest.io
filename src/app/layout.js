import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { QuizProvider } from '@/context/QuizContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import SiteWorkspaceShell from '@/components/SiteWorkspaceShell';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-body',
});

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-heading',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata = {
  metadataBase: new URL('https://gktest.io'),
  title: 'GKTest Academy (GK India Academy) — General Knowledge, Current Affairs & Government Exam Preparation',
  description:
    'Prepare smart for UPSC, SSC, Railway, Banking, Teaching & State PSC exams with free Subject-wise, State-wise (36), and Exam-wise GK MCQs, mock tests, and XP levels.',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://gktest.io/',
    siteName: 'GKTest Academy',
    title: 'GKTest Academy — General Knowledge, Current Affairs & Government Exam Preparation',
    description:
      'Interactive General Knowledge MCQs, State-wise & Exam-wise practice, and timed mock tests for Indian competitive exam aspirants.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GKTest Academy — General Knowledge & Competitive Exam MCQs',
    description:
      'Practice Subject-wise, State-wise (36), and Exam-wise GK MCQs with instant explanations on gktest.io.',
  },
  icons: {
    icon: '/favicon.svg',
  },
  verification: {
    google: 'm-M8cTv8u-EcFT1YecaRbqiPDb-OrGUW5-knNt5XGpQ',
  },
};

const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'EducationalOrganization',
      '@id': 'https://gktest.io/#organization',
      name: 'GKTest Academy',
      alternateName: 'GK India Academy',
      url: 'https://gktest.io/',
      sameAs: ['https://www.youtube.com/@GKIndia-Academy'],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://gktest.io/#website',
      url: 'https://gktest.io/',
      name: 'GKTest Academy',
      publisher: { '@id': 'https://gktest.io/#organization' },
      potentialAction: {
        '@type': 'SearchAction',
        target: 'https://gktest.io/practice/?search={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${outfit.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
        />
        <QuizProvider>
          <AnalyticsTracker />
          <Navbar />
          <main className="site-main">
            <SiteWorkspaceShell>{children}</SiteWorkspaceShell>
          </main>
          <Footer />
        </QuizProvider>
      </body>
    </html>
  );
}
