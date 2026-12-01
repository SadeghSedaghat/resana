import { NextRequest, NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { loginSchema } from '@resana/shared';
import {
  verifyPassword,
  findMemoryUserByEmail,
  getMemoryUserMemberships,
  createScopedDAL,
  prisma,
  globalMemoryStore,
  loadStoreFromDisk,
} from '@resana/db';
import { checkRateLimit } from '@/lib/rate-limiter';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rateCheck = checkRateLimit(`login:${ip}`, 15, 60);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: `تلاش‌های بیش از حد مجاز. لطفاً ${rateCheck.retryAfter} ثانیه دیگر تلاش کنید.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { email, password } = loginSchema.parse(body);

    if (globalMemoryStore.users.size === 0) {
      loadStoreFromDisk();
    }

    let authUser: {
      id: string;
      email: string;
      name: string;
      organizationId: string;
      organizationName: string;
      role: string;
    } | null = null;

    if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
      try {
        const user = await prisma.user.findUnique({
          where: { email },
          include: { memberships: { include: { organization: true, role: true } } },
        });
        if (user && !user.deletedAt && (await verifyPassword(password, user.passwordHash))) {
          const m = user.memberships[0];
          authUser = {
            id: user.id,
            email: user.email,
            name: user.name,
            organizationId: m?.organizationId || 'seller-demo-uuid-1',
            organizationName: m?.organization?.name || 'فروشگاه رسانا',
            role: m?.role?.name || 'OWNER',
          };
        }
      } catch {}
    }

    if (!authUser) {
      const memUser = findMemoryUserByEmail(email);
      if (memUser && (await verifyPassword(password, memUser.passwordHash))) {
        const memberships = getMemoryUserMemberships(memUser.id);
        const primary = memberships[0];
        authUser = {
          id: memUser.id,
          email: memUser.email,
          name: memUser.name,
          organizationId: primary?.organizationId || 'seller-demo-uuid-1',
          organizationName: primary?.organizationName || memUser.storeName || 'فروشگاه رسانا',
          role: primary?.role || 'OWNER',
        };
      }
    }

    if (!authUser) {
      return NextResponse.json({ error: 'ایمیل یا رمز عبور نادرست است.' }, { status: 401 });
    }

    const secret =
      process.env.AUTH_SECRET ||
      process.env.NEXTAUTH_SECRET ||
      'rasana-secret-key-32-chars-minimum-needed-for-jwt';

    const token = await encode({
      token: {
        id: authUser.id,
        email: authUser.email,
        name: authUser.name,
        organizationId: authUser.organizationId,
        organizationName: authUser.organizationName,
        storeName: authUser.organizationName,
        role: authUser.role,
      },
      secret,
      maxAge: 7 * 24 * 60 * 60,
    });

    const dal = createScopedDAL(authUser.organizationId);
    await dal.addActivityLog({
      actorId: authUser.id,
      actorEmail: authUser.email,
      action: 'USER_LOGIN',
      resource: 'Auth',
      resourceId: authUser.id,
      ipAddress: ip,
      metadata: { method: 'api-login' },
    });

    const res = NextResponse.json({
      success: true,
      user: {
        id: authUser.id,
        email: authUser.email,
        name: authUser.name,
        role: authUser.role,
        organizationId: authUser.organizationId,
        organizationName: authUser.organizationName,
      },
    });

    const isHttps = (process.env.NEXTAUTH_URL || '').startsWith('https://');
    const cookieName = isHttps
      ? '__Secure-next-auth.session-token'
      : 'next-auth.session-token';

    res.cookies.set(cookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: isHttps,
      maxAge: 7 * 24 * 60 * 60,
    });

    return res;
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در ورود' }, { status: 500 });
  }
}
