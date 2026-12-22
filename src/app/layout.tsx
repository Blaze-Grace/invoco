import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { QueryProvider } from '@/components/providers/query-provider';
import { ToastProvider } from '@/components/ui/toast';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  applicationName: 'InvoCo',
  title: {
    default: 'InvoCo — Client Operations, Change Requests & Invoicing',
    template: 'InvoCo — %s',
  },
  description:
    'Manage clients, projects, agreements, client change requests, approvals, and multi-currency invoicing from one clean workspace.',
  keywords: [
    'InvoCo',
    'invoicing software',
    'client portal',
    'change requests',
    'agency billing',
    'freelance invoicing',
  ],
  openGraph: {
    type: 'website',
    siteName: 'InvoCo',
    title: 'InvoCo — Client Operations, Change Requests & Invoicing',
    description:
      'Manage clients, projects, agreements, client change requests, approvals, and multi-currency invoicing.',
    images: [{ url: '/og-image.jpg', width: 1024, height: 1024, alt: 'InvoCo' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'InvoCo — Client Operations, Change Requests & Invoicing',
    description:
      'Manage clients, projects, agreements, client change requests, approvals, and multi-currency invoicing.',
    images: ['/og-image.jpg'],
  },
  icons: {
    icon: '/icon.jpg',
    apple: '/icon.jpg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#F4F5F7] text-[#111827] min-h-screen antialiased selection:bg-[#C4F468] selection:text-[#111827]">
        <QueryProvider>
          <ToastProvider>{children}</ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
