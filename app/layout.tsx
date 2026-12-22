import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';

export const metadata: Metadata = {
  title: 'Enna Speed Da!',
  description:
    'Enna Speed Da! — Real-time multiplayer quiz game with independent per-question timing, dual Top 10 standings, per-question English/Tamil/Hindi support, PDF import with OCR fallback, custom avatars, and global ranked leaderboards.',
  openGraph: {
    title: 'Enna Speed Da!',
    description:
      'Compete live on synchronized server timers with up to 100 players per room, dual Top 10 standings, and per-question English, Tamil, or Hindi questions.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Enna Speed Da!',
    description:
      'Compete live on synchronized server timers with up to 100 players per room, dual Top 10 standings, and per-question English, Tamil, or Hindi questions.',
  },
};

const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Tamil:wght@400;500;600;700&family=Noto+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
      </head>
      <body
        className="min-h-screen bg-[#F7F8FA] text-[#0F172A] dark:bg-[#0D1117] dark:text-[#F1F5F9] transition-colors duration-150"
        suppressHydrationWarning
      >
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
