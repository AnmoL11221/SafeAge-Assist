import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SafeAge Assist — Intelligent Elderly Care',
  description: 'Autonomous AI-powered elderly care platform for health monitoring, medication management, and caregiver support.',
  keywords: ['elderly care', 'AI healthcare', 'medication reminder', 'health monitoring'],
  authors: [{ name: 'SafeAge Assist' }],
};

export const viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: { fontFamily: 'var(--font-inter)', borderRadius: '12px' },
          }}
          richColors
        />
      </body>
    </html>
  );
}
