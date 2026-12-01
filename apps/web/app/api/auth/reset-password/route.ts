import { NextRequest, NextResponse } from 'next/server';
import { resetPasswordSchema } from '@resana/shared';
import { hashPassword, consumeMemoryPasswordResetToken } from '@resana/db';
import { checkRateLimit } from '@/lib/rate-limiter';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rate = checkRateLimit(`reset-pw:${ip}`, 10, 60);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `درخواست‌های بیش از حد مجاز. لطفاً ${rate.retryAfter} ثانیه دیگر تلاش کنید.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const newHash = await hashPassword(password);
    const ok = consumeMemoryPasswordResetToken(token, newHash);

    if (!ok) {
      return NextResponse.json(
        { error: 'توکن بازیابی نامعتبر یا منقضی شده است.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'رمز عبور شما با موفقیت تغییر یافت. اکنون می‌توانید وارد شوید.',
    });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی رمز عبور', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: 'خطا در بازنشانی رمز عبور' }, { status: 500 });
  }
}
