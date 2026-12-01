import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, ProductStatus, OrderStatus, SyncJobStatus } from '@resana/db';
import { sumMoney, calculateAverageOrderValue } from '@resana/shared';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('analytics:read');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const days = Math.min(365, Math.max(1, parseInt(searchParams.get('days') || '30', 10) || 30));
  const cutoff = Date.now() - days * 86400000;
  const prevCutoff = cutoff - days * 86400000;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const [products, orders, connections, jobs, activities] = await Promise.all([
    dal.getProducts(),
    dal.getOrders(),
    dal.getChannelAccounts(),
    dal.getAllSyncJobs(),
    dal.getActivityLogs({ limit: 10 }),
  ]);

  const activeOrders = orders.filter(
    (o) => o.status !== OrderStatus.CANCELLED && o.orderedAt.getTime() >= cutoff
  );
  const prevOrders = orders.filter(
    (o) =>
      o.status !== OrderStatus.CANCELLED &&
      o.orderedAt.getTime() >= prevCutoff &&
      o.orderedAt.getTime() < cutoff
  );

  const totalRevenue = sumMoney(activeOrders.map((o) => o.totalAmount));
  const prevRevenue = sumMoney(prevOrders.map((o) => o.totalAmount));
  const orderCount = activeOrders.length;
  const averageOrderValue = calculateAverageOrderValue(totalRevenue, orderCount);

  const completedJobs = jobs.filter((j) => j.status === SyncJobStatus.COMPLETED).length;
  const failedJobs = jobs.filter((j) => j.status === SyncJobStatus.FAILED).length;
  const finishedJobs = completedJobs + failedJobs;
  const syncSuccessRate = finishedJobs > 0 ? Math.round((completedJobs / finishedJobs) * 100) : 100;

  const inventoryBreakdown = {
    active: products.filter((p) => p.status === ProductStatus.ACTIVE).length,
    draft: products.filter((p) => p.status === ProductStatus.DRAFT).length,
    archived: products.filter((p) => p.status === ProductStatus.ARCHIVED).length,
    outOfStock: products.filter(
      (p) => p.status === ProductStatus.OUT_OF_STOCK || p.inventoryQuantity === 0
    ).length,
    lowStock: products.filter((p) => p.inventoryQuantity > 0 && p.inventoryQuantity <= 5).length,
  };

  // Daily series over the selected window (up to 14 buckets for readable chart)
  const bucketCount = Math.min(14, days);
  const bucketMs = (days * 86400000) / bucketCount;
  const revenueSeries = Array.from({ length: bucketCount }, (_, idx) => {
    const start = cutoff + idx * bucketMs;
    const end = start + bucketMs;
    const bucketOrders = activeOrders.filter(
      (o) => o.orderedAt.getTime() >= start && o.orderedAt.getTime() < end
    );
    return {
      date: new Date(start).toISOString(),
      revenue: sumMoney(bucketOrders.map((o) => o.totalAmount)),
      orders: bucketOrders.length,
    };
  });

  return NextResponse.json({
    isDemoData: true,
    rangeDays: days,
    kpis: {
      totalProducts: products.length,
      activeProducts: inventoryBreakdown.active,
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.status === OrderStatus.PENDING).length,
      connectedMarketplaces: connections.filter((c) => c.status === 'CONNECTED').length,
      failedSyncJobs: failedJobs,
      totalRevenue,
      previousPeriodRevenue: prevRevenue,
      periodOrders: orderCount,
      averageOrderValue,
      syncSuccessRate,
    },
    inventoryBreakdown,
    revenueSeries,
    recentOrders: orders.slice(0, 5),
    recentActivities: activities,
  });
}
