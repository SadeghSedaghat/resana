import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import { redirect } from 'next/navigation';

export interface AuthenticatedSeller {
  id: string;
  email: string;
  name: string;
  storeName?: string;
}

export async function getServerAuthSession() {
  return await getServerSession(authOptions);
}

export async function getCurrentSeller(): Promise<AuthenticatedSeller | null> {
  const session = await getServerAuthSession();
  if (!session?.user || !(session.user as any).id) {
    return null;
  }

  return {
    id: (session.user as any).id,
    email: session.user.email!,
    name: session.user.name!,
    storeName: (session.user as any).storeName,
  };
}

export async function requireAuth(): Promise<AuthenticatedSeller> {
  const seller = await getCurrentSeller();
  if (!seller) {
    redirect('/login');
  }
  return seller;
}
