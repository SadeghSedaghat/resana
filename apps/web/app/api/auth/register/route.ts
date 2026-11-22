import { NextRequest, NextResponse } from 'next/server';
import { registerSchema } from '@resana/shared';
import { prisma, hashPassword, globalMemoryStore, saveStoreToDisk } from '@resana/db';
import { checkRateLimit } from '@/lib/rate-limiter';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rateCheck = checkRateLimit(`register:${ip}`, 5, 60);

  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: `درخواست‌های بیش از حد مجاز. لطفاً ${rateCheck.retryAfter} ثادیه دیگر مجدداً تلاش کنید.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const passwordHash = await hashPassword(data.password);

    // Try Prisma only if driver is explicitly set to prisma and DATABASE_URL is provided
    if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
      try {
        const existing = await prisma.seller.findUnique({
          where: { email: data.email },
        });

        if (existing) {
          return NextResponse.json({ error: 'کاربری با این ایمیل قبلاً ثبت‌نام کرده است.' }, { status: 400 });
        }

        const seller = await prisma.seller.create({
          data: {
            email: data.email,
            passwordHash,
            name: data.name,
            storeName: data.storeName,
          },
        });

        return NextResponse.json({
          success: true,
          message: 'ثبت‌نام با موفقیت انجام شد.',
          seller: { id: seller.id, email: seller.email, name: seller.name },
        });
      } catch (err: any) {
        console.error('[Register Error] Prisma create failed:', err.message || err);
      }
    }

    // Check memory store
    for (const s of globalMemoryStore.sellers.values()) {
      if (s.email.toLowerCase() === data.email.toLowerCase()) {
        return NextResponse.json({ error: 'کاربری با این ایمیل قبلاً ثبت‌نام کرده است.' }, { status: 400 });
      }
    }

    const id = crypto.randomUUID();
    const newSeller = {
      id,
      email: data.email,
      passwordHash,
      name: data.name,
      storeName: data.storeName,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    globalMemoryStore.sellers.set(id, newSeller);
    saveStoreToDisk();

    return NextResponse.json({
      success: true,
      message: 'ثبت‌نام با موفقیت انجام شد.',
      seller: { id: newSeller.id, email: newSeller.email, name: newSeller.name },
    });
  } catch (err: any) {
    if (err.errors) {
      console.error(`[Validation Error] POST /api/auth/register validation failed:`, err.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(' | '));
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    console.error(`[Server Error] POST /api/auth/register failed:`, err.message || err);
    return NextResponse.json({ error: err.message || 'خطا در ثبت‌نام' }, { status: 500 });
  }
}
