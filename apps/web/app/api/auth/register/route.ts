import { NextRequest, NextResponse } from 'next/server';
import { registerSchema } from '@resana/shared';
import {
  prisma,
  hashPassword,
  createMemoryUserWithOrganization,
  createScopedDAL,
  findMemoryUserByEmail,
} from '@resana/db';
import { checkRateLimit } from '@/lib/rate-limiter';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rateCheck = checkRateLimit(`register:${ip}`, 10, 60);

  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: `درخواست‌های بیش از حد مجاز. لطفاً ${rateCheck.retryAfter} ثانیه دیگر مجدداً تلاش کنید.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const data = registerSchema.parse(body);
    const passwordHash = await hashPassword(data.password);

    if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
      try {
        const existing = await prisma.user.findUnique({ where: { email: data.email } });
        if (existing) {
          return NextResponse.json({ error: 'کاربری با این ایمیل قبلاً ثبت‌نام کرده است.' }, { status: 400 });
        }

        const ownerRole = await prisma.role.upsert({
          where: { name: 'OWNER' },
          update: {},
          create: { name: 'OWNER', description: 'Organization Owner' },
        });

        const org = await prisma.organization.create({
          data: {
            name: data.storeName,
            slug: `org-${Date.now().toString(36)}`,
          },
        });

        const user = await prisma.user.create({
          data: {
            email: data.email,
            passwordHash,
            name: data.name,
            memberships: {
              create: {
                organizationId: org.id,
                roleId: ownerRole.id,
              },
            },
          },
        });

        const dal = createScopedDAL(org.id, 'prisma');
        await dal.addActivityLog({
          actorId: user.id,
          actorEmail: user.email,
          action: 'USER_REGISTERED',
          resource: 'User',
          resourceId: user.id,
          ipAddress: ip,
          metadata: { organizationId: org.id, role: 'OWNER' },
        });

        return NextResponse.json(
          {
            success: true,
            message: 'ثبت‌نام با موفقیت انجام شد.',
            user: { id: user.id, email: user.email, name: user.name },
            organization: { id: org.id, name: org.name },
          },
          { status: 201 }
        );
      } catch (err: any) {
        console.error('[Register Error] Prisma create failed:', err.message || err);
      }
    }

    if (findMemoryUserByEmail(data.email)) {
      return NextResponse.json({ error: 'کاربری با این ایمیل قبلاً ثبت‌نام کرده است.' }, { status: 400 });
    }

    const created = createMemoryUserWithOrganization({
      email: data.email,
      name: data.name,
      storeName: data.storeName,
      passwordHash,
    });

    const dal = createScopedDAL(created.org.id);
    await dal.addActivityLog({
      actorId: created.user.id,
      actorEmail: created.user.email,
      action: 'USER_REGISTERED',
      resource: 'User',
      resourceId: created.user.id,
      ipAddress: ip,
      metadata: { organizationId: created.org.id, role: created.role },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'ثبت‌نام با موفقیت انجام شد.',
        user: { id: created.user.id, email: created.user.email, name: created.user.name },
        organization: { id: created.org.id, name: created.org.name },
        seller: { id: created.org.id, email: created.user.email, name: created.user.name },
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در ثبت‌نام' }, { status: 500 });
  }
}
