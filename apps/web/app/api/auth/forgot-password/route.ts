import { NextRequest, NextResponse } from 'next/server';
import { forgotPasswordSchema } from '@resana/shared';
import { createMemoryPasswordResetToken } from '@resana/db';
import { checkRateLimit } from '@/lib/rate-limiter';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rate = checkRateLimit(`forgot-pw:${ip}`, 5, 60);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `درخواست‌های بیش از حد مجاز. لطفاً ${rate.retryAfter} ثانیه دیگر تلاش کنید.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { email } = forgotPasswordSchema.parse(body);

    const issued = createMemoryPasswordResetToken(email);

    // Always return generic success message to prevent email enumeration
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.json({
      success: true,
      message: 'اگر حساب کاربری با این ایمیل ثبت شده باشد، لینک بازیابی رمز عبور صادر خواهد شد.',
      // In local MVP demo mode without an SMTP server, return preview link for UI testing
      ...(issued && process.env.NODE_ENV !== 'production'
        ? {
            demoMode: true,
            demoResetUrl: `${baseUrl}/reset-password?token=${issued.token}`,
            demoToken: issued.token,
          }
        : {}),
    });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'ایمیل نامعتبر است.', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: 'خطا در درخواست بازیابی رمز عبور' }, { status: 500 });
  }
}
