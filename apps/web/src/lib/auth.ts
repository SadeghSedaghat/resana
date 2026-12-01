import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import {
  prisma,
  verifyPassword,
  findMemoryUserByEmail,
  getMemoryUserMemberships,
  createScopedDAL,
  globalMemoryStore,
  loadStoreFromDisk,
} from '@resana/db';
import { DEMO_ACCOUNTS } from '@resana/shared';

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    updateAge: 24 * 60 * 60, // Rotate/refresh every 24h
  },
  cookies: {
    sessionToken: {
      name: (process.env.NEXTAUTH_URL || '').startsWith('https://')
        ? '__Secure-next-auth.session-token'
        : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: (process.env.NEXTAUTH_URL || '').startsWith('https://'),
      },
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'ایمیل', type: 'email' },
        password: { label: 'رمز عبور', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('لطفاً ایمیل و رمز عبور را وارد کنید.');
        }

        const email = credentials.email.toLowerCase().trim();

        if (globalMemoryStore.users.size === 0) {
          loadStoreFromDisk();
        }

        if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
          try {
            const user = await prisma.user.findUnique({
              where: { email },
              include: {
                memberships: {
                  include: { organization: true, role: true },
                },
              },
            });

            if (user && !user.deletedAt) {
              const isValid = await verifyPassword(credentials.password, user.passwordHash);
              if (!isValid) {
                throw new Error('ایمیل یا رمز عبور اشتباه است.');
              }
              const primary = user.memberships[0];
              const orgId = primary?.organizationId || 'seller-demo-uuid-1';
              const orgName = primary?.organization?.name || 'سازمان رسانا';
              const role = primary?.role?.name || 'OWNER';

              try {
                const dal = createScopedDAL(orgId);
                await dal.addActivityLog({
                  actorId: user.id,
                  actorEmail: user.email,
                  action: 'USER_LOGIN',
                  resource: 'Auth',
                  resourceId: user.id,
                  result: 'SUCCESS',
                  metadata: { method: 'credentials' },
                });
              } catch {}

              return {
                id: user.id,
                email: user.email,
                name: user.name,
                organizationId: orgId,
                organizationName: orgName,
                storeName: orgName,
                role,
              } as any;
            }
          } catch (err: any) {
            if (err.message?.includes('اشتباه است')) throw err;
            console.error('[Auth Error] Prisma lookup failed:', err.message || err);
          }
        }

        const memUser = findMemoryUserByEmail(email);
        if (memUser) {
          const isValid = await verifyPassword(credentials.password, memUser.passwordHash);
          if (!isValid) {
            throw new Error('ایمیل یا رمز عبور اشتباه است.');
          }
          const memberships = getMemoryUserMemberships(memUser.id);
          const primary = memberships[0];
          const orgId = primary?.organizationId || 'seller-demo-uuid-1';
          const orgName = primary?.organizationName || memUser.storeName || 'فروشگاه رسانا';
          const role = primary?.role || 'OWNER';

          try {
            const dal = createScopedDAL(orgId);
            await dal.addActivityLog({
              actorId: memUser.id,
              actorEmail: memUser.email,
              action: 'USER_LOGIN',
              resource: 'Auth',
              resourceId: memUser.id,
              result: 'SUCCESS',
              metadata: { method: 'credentials' },
            });
          } catch {}

          return {
            id: memUser.id,
            email: memUser.email,
            name: memUser.name,
            organizationId: orgId,
            organizationName: orgName,
            storeName: orgName,
            role,
          } as any;
        }

        // Demo fallback safeguard
        const demoEntry = Object.values(DEMO_ACCOUNTS).find(
          (a) => a.email.toLowerCase() === email && a.password === credentials.password
        );
        if (demoEntry) {
          return {
            id: demoEntry.id,
            email: demoEntry.email,
            name: demoEntry.name,
            organizationId: demoEntry.organizationId === 'org-rasana-main' ? 'seller-demo-uuid-1' : demoEntry.organizationId,
            organizationName: demoEntry.organizationName,
            storeName: demoEntry.organizationName,
            role: demoEntry.role,
          } as any;
        }

        throw new Error('کاربری با این مشخصات یافت نشد.');
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as any;
        token.id = u.id;
        token.email = u.email;
        token.name = u.name;
        token.organizationId = u.organizationId;
        token.organizationName = u.organizationName;
        token.storeName = u.storeName || u.organizationName;
        token.role = u.role || 'OWNER';
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        const su = session.user as any;
        su.id = token.id;
        su.userId = token.id;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        su.organizationId = token.organizationId;
        su.organizationName = token.organizationName;
        su.storeName = token.storeName || token.organizationName;
        su.role = token.role || 'OWNER';
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'rasana-secret-key-32-chars-minimum-needed-for-jwt',
};
