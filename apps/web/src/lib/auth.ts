import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma, verifyPassword, globalMemoryStore, DEMO_SELLER, loadStoreFromDisk } from '@resana/db';

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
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

        if (globalMemoryStore.sellers.size === 0) {
          loadStoreFromDisk();
        }

        // Try Prisma only if driver is explicitly set to prisma and DATABASE_URL is provided
        if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
          try {
            const seller = await prisma.seller.findUnique({
              where: { email },
            });

            if (seller) {
              const isValid = await verifyPassword(credentials.password, seller.passwordHash);
              if (!isValid) {
                throw new Error('ایمیل یا رمز عبور اشتباه است.');
              }
              return {
                id: seller.id,
                email: seller.email,
                name: seller.name,
                storeName: seller.storeName,
              };
            }
          } catch (err: any) {
            console.error('[Auth Error] Prisma lookup failed:', err.message || err);
          }
        }

        // Memory store check
        for (const seller of globalMemoryStore.sellers.values()) {
          if (seller.email.toLowerCase() === email) {
            const isValid = await verifyPassword(credentials.password, seller.passwordHash);
            if (!isValid) {
              throw new Error('ایمیل یا رمز عبور اشتباه است.');
            }
            return {
              id: seller.id,
              email: seller.email,
              name: seller.name,
              storeName: seller.storeName,
            };
          }
        }

        // Fallback for demo seller account credentials
        if (email === DEMO_SELLER.email.toLowerCase() && credentials.password === DEMO_SELLER.password) {
          const demoId = 'seller-demo-uuid-1';
          return {
            id: demoId,
            email: DEMO_SELLER.email,
            name: DEMO_SELLER.name,
            storeName: DEMO_SELLER.storeName,
          };
        }

        throw new Error('کاربری با این مشخصات یافت نشد.');
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.storeName = (user as any).storeName;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        (session.user as any).storeName = token.storeName;
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'rasana-secret-key-32-chars-minimum-needed-for-jwt',
};
