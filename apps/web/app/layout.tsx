import type { Metadata } from 'next';
import { vazirmatn } from '@/lib/font';
import './globals.css';
import { SessionProvider } from '@/components/providers/SessionProvider';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: 'رسانا | مدیریت ساده فروشگاه آنلاین و غرفه باسلام',
  description:
    'مدیریت یکپارچه محصولات، سفارشات، دستیار هوشمند متن و غرفه باسلام',
  icons: {
    icon: '/icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} dark`}>
      <body className="min-h-screen bg-background font-sans antialiased text-foreground relative selection:bg-primary/25 selection:text-primary">
        <div className="fixed inset-0 pointer-events-none z-0 bg-brand-glow" aria-hidden="true" />
        <div className="relative z-10 min-h-screen flex flex-col">
          <SessionProvider>
            <ToastProvider>{children}</ToastProvider>
          </SessionProvider>
        </div>
      </body>
    </html>
  );
}
