import type { Metadata, Viewport } from 'next';
import { Dancing_Script, Fraunces, Inter } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '600'],
  style: ['normal', 'italic'],
  variable: '--serif',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--sans',
});

const dancingScript = Dancing_Script({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--script',
});

export const metadata: Metadata = {
  title: 'Flaura Dashboard',
  description:
    'Flaura is a personal productivity dashboard with an overview of charts, an Eisenhower Matrix task board, a backlog with progress and deadlines, a timeline, a weekly report, and a habit tracker with a consistency heatmap.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} ${dancingScript.variable}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
