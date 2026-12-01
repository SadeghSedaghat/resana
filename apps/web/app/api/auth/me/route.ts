import { NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { getPermissionsForRole } from '@resana/shared';

export async function GET() {
  const ctx = await getCurrentSeller();
  if (!ctx) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: ctx.userId,
      email: ctx.email,
      name: ctx.name,
    },
    organization: {
      id: ctx.organizationId,
      name: ctx.organizationName,
    },
    role: ctx.role,
    permissions: getPermissionsForRole(ctx.role),
    organizations: ctx.organizations,
  });
}
