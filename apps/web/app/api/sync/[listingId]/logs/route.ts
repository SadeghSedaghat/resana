import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL } from '@resana/db';

export async function GET(req: NextRequest, { params }: { params: { listingId: string } }) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const dal = createScopedDAL(seller.id);
  const logs = await dal.getSyncLogs(params.listingId);

  return NextResponse.json({ logs });
}
