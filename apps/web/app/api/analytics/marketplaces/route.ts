import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, OrderStatus, SyncJobStatus, ListingStatus } from '@resana/db';
import { ALL_CHANNELS, CHANNELS, sumMoney } from '@resana/shared';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('analytics:read');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const days = Math.min(365, Math.max(1, parseInt(searchParams.get('days') || '30', 10) || 30));
  const cutoff = Date.now() - days * 86400000;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const [orders, listings, jobs] = await Promise.all([
    dal.getOrders(),
    dal.getAllListings(),
    dal.getAllSyncJobs(),
  ]);

  const marketplaces = ALL_CHANNELS.map((provider) => {
    const provOrders = orders.filter(
      (o) =>
        o.sourceProvider === provider &&
        o.status !== OrderStatus.CANCELLED &&
        o.orderedAt.getTime() >= cutoff
    );
    const provListings = listings.filter((l) => l.channel === provider);
    const provJobs = jobs.filter((j) => j.provider === provider);
    const completed = provJobs.filter((j) => j.status === SyncJobStatus.COMPLETED).length;
    const failed = provJobs.filter((j) => j.status === SyncJobStatus.FAILED).length;
    const totalFinished = completed + failed;

    return {
      provider,
      nameFa: CHANNELS[provider].nameFa,
      isSimulated: CHANNELS[provider].isSimulated,
      orderCount: provOrders.length,
      revenue: sumMoney(provOrders.map((o) => o.totalAmount)),
      liveListings: provListings.filter((l) => l.status === ListingStatus.LIVE).length,
      totalListings: provListings.length,
      syncSuccessRate: totalFinished > 0 ? Math.round((completed / totalFinished) * 100) : 100,
    };
  });

  return NextResponse.json({
    isDemoData: true,
    rangeDays: days,
    marketplaces,
  });
}
