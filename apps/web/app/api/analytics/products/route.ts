import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL, OrderStatus } from '@resana/db';
import { addMoney, multiplyMoney } from '@resana/shared';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('analytics:read');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const days = Math.min(365, Math.max(1, parseInt(searchParams.get('days') || '30', 10) || 30));
  const cutoff = Date.now() - days * 86400000;

  const dal = createScopedDAL(auth.ctx.organizationId);
  const [products, orders] = await Promise.all([dal.getProducts(), dal.getOrders()]);

  const statsMap = new Map<
    string,
    { sku: string; title: string; unitsSold: number; revenue: number; inventory: number; status: string }
  >();

  for (const p of products) {
    statsMap.set(p.sku, {
      sku: p.sku,
      title: p.title,
      unitsSold: 0,
      revenue: 0,
      inventory: p.inventoryQuantity,
      status: p.status,
    });
  }

  for (const ord of orders) {
    if (ord.status === OrderStatus.CANCELLED || ord.orderedAt.getTime() < cutoff) continue;
    for (const item of ord.items) {
      const existing = statsMap.get(item.sku) || {
        sku: item.sku,
        title: item.title,
        unitsSold: 0,
        revenue: 0,
        inventory: 0,
        status: 'ACTIVE',
      };
      existing.unitsSold += item.quantity;
      existing.revenue = addMoney(existing.revenue, multiplyMoney(item.unitPrice, item.quantity));
      statsMap.set(item.sku, existing);
    }
  }

  const productPerformance = Array.from(statsMap.values()).sort((a, b) => b.revenue - a.revenue);

  return NextResponse.json({
    isDemoData: true,
    rangeDays: days,
    products: productPerformance,
  });
}
