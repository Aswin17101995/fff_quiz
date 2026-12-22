import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';

export const metadata: Metadata = {
  title: 'Fastest Finger First',
  description:
    'Multilingual real-time multiplayer quiz game in English, Tamil, and Hindi with Server-Sent Events, PDF question import with OCR fallback, custom avatars, and global ranked leaderboards.',
  openGraph: {
    title: 'Fastest Finger First',
    description:
      'Compete live in English, Tamil, or Hindi on synchronized server timers with up to 100 players per room.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fastest Finger First',
    description:
      'Compete live in English, Tamil, or Hindi on synchronized server timers with up to 100 players per room.',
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
