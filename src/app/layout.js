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

export const metadata = {
  title: 'GK India Academy — Interactive GK MCQs, Points & Level-Up Practice',
  description:
    'Test your General Knowledge with exam-oriented MCQs, earn points, unlock higher levels, and prepare smart for UPSC, SSC, Railway, Banking, and State PSC exams.',
  icons: {
    icon: '/favicon.svg',
  },
  verification: {
    google: 'm-M8cTv8u-EcFT1YecaRbqiPDb-OrGUW5-knNt5XGpQ',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${outfit.variable}`}>
      <body>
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
