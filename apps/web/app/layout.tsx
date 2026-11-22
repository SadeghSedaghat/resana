import type { Metadata } from 'next';
import { vazirmatn } from '@/lib/font';
import './globals.css';
import { SessionProvider } from '@/components/providers/SessionProvider';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: 'رسانا | یکبار ثبت، همه‌جا منتشر',
  description: 'پلتفرم یکپارچه‌سازی و همگام‌سازی محصولات در دیجی‌کالا، باسلام و دیوار',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="min-h-screen bg-background font-sans antialiased text-foreground">
        <SessionProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
