import { getServerSession } from 'next-auth';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import { authOptions } from './auth';
import {
  getMemoryUserMemberships,
  prisma,
  globalMemoryStore,
  loadStoreFromDisk,
} from '@resana/db';
import { hasPermission, PermissionCode, RoleName } from '@resana/shared';

export const ACTIVE_ORG_COOKIE = 'rasana_active_org';

export interface OrganizationMembershipSummary {
  organizationId: string;
  organizationName: string;
  slug: string;
  role: RoleName;
}

export interface AuthenticatedSeller {
  id: string; // Active organizationId (tenant scope)
  userId: string;
  organizationId: string;
  organizationName: string;
  email: string;
  name: string;
  storeName: string;
  role: RoleName;
  organizations: OrganizationMembershipSummary[];
}

export async function getServerAuthSession() {
  return await getServerSession(authOptions);
}

async function resolveMemberships(userId: string): Promise<OrganizationMembershipSummary[]> {
  if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
    try {
      const list = await prisma.organizationMember.findMany({
        where: { userId },
        include: { organization: true, role: true },
      });
      if (list.length > 0) {
        return list.map((m) => ({
          organizationId: m.organizationId,
          organizationName: m.organization.name,
          slug: m.organization.slug,
          role: m.role.name as RoleName,
        }));
      }
    } catch {}
  }

  if (globalMemoryStore.members.size === 0) {
    loadStoreFromDisk();
  }
  return getMemoryUserMemberships(userId) as OrganizationMembershipSummary[];
}

export async function getCurrentSeller(): Promise<AuthenticatedSeller | null> {
  const session = await getServerAuthSession();
  const su = session?.user as any;
  if (!su || !su.id) {
    return null;
  }

  const userId = String(su.id);
  const memberships = await resolveMemberships(userId);

  let activeOrgId: string = su.organizationId || 'seller-demo-uuid-1';
  let activeOrgName: string = su.organizationName || su.storeName || 'فروشگاه رسانا';
  let activeRole: RoleName = (su.role as RoleName) || 'OWNER';

  try {
    const cookieStore = cookies();
    const requestedOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;
    if (requestedOrgId) {
      const matched = memberships.find((m) => m.organizationId === requestedOrgId);
      if (matched) {
        activeOrgId = matched.organizationId;
        activeOrgName = matched.organizationName;
        activeRole = matched.role;
      }
    } else if (memberships.length > 0) {
      const matched = memberships.find((m) => m.organizationId === activeOrgId) || memberships[0];
      activeOrgId = matched.organizationId;
      activeOrgName = matched.organizationName;
      activeRole = matched.role;
    }
  } catch {
    // Outside Next.js request scope (e.g. unit test), use session defaults
  }

  return {
    id: activeOrgId,
    userId,
    organizationId: activeOrgId,
    organizationName: activeOrgName,
    email: su.email || '',
    name: su.name || 'کاربر',
    storeName: activeOrgName,
    role: activeRole,
    organizations:
      memberships.length > 0
        ? memberships
        : [{ organizationId: activeOrgId, organizationName: activeOrgName, slug: activeOrgId, role: activeRole }],
  };
}

export async function requireAuth(): Promise<AuthenticatedSeller> {
  const seller = await getCurrentSeller();
  if (!seller) {
    redirect('/login');
  }
  return seller;
}

export async function requireApiPermission(
  permission: PermissionCode,
  req?: NextRequest
): Promise<{ ctx: AuthenticatedSeller; errorResponse?: never } | { ctx?: never; errorResponse: NextResponse }> {
  if (req && req.method !== 'GET' && req.method !== 'HEAD') {
    const csrfError = verifyCsrfOrigin(req);
    if (csrfError) return { errorResponse: csrfError };
  }

  const ctx = await getCurrentSeller();
  if (!ctx) {
    return {
      errorResponse: NextResponse.json(
        { error: 'احراز هویت الزامی است.', code: 'UNAUTHORIZED' },
        { status: 401 }
      ),
    };
  }

  if (!hasPermission(ctx.role, permission)) {
    return {
      errorResponse: NextResponse.json(
        {
          error: 'دسترسی غیرمجاز: نقش کاربری شما مجوز انجام این عملیات را ندارد.',
          code: 'FORBIDDEN',
          requiredPermission: permission,
          currentRole: ctx.role,
        },
        { status: 403 }
      ),
    };
  }

  return { ctx };
}

export function verifyCsrfOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (!origin || !host) return null;

  try {
    const originUrl = new URL(origin);
    if (originUrl.host !== host) {
      return NextResponse.json(
        { error: 'درخواست نامعتبر از مبدأ خارجی (CSRF Blocked).', code: 'CSRF_FORBIDDEN' },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json({ error: 'هدر Origin نامعتبر است.' }, { status: 403 });
  }

  return null;
}
