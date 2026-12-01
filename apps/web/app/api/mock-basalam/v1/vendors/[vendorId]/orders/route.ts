import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { basalamMockServer, MarketplaceProviderError } from '@resana/adapters';
import { createScopedDAL, ChannelType } from '@resana/db';

// Mirrors GET https://openapi.basalam.com/v1/vendors/{vendor_id}/orders
export async function GET(req: NextRequest, { params }: { params: { vendorId: string } }) {
  try {
    const authHeader = req.headers.get('authorization');
    const tok = basalamMockServer.verifyBearerToken(authHeader, 'vendor.order.read');
    const vendorId = Number(params.vendorId);

    if (tok.vendorId !== vendorId) {
      return NextResponse.json({ error: 'vendor_mismatch' }, { status: 403 });
    }

    const seller = await getCurrentSeller();
    const orgId = seller?.organizationId || tok.organizationId;
    const dal = createScopedDAL(orgId);
    const orders = await dal.getOrders({ sourceProvider: ChannelType.BASALAM });

    return NextResponse.json({
      data: orders.map((o) => ({
        id: o.externalOrderId || o.orderNumber,
        order_number: o.orderNumber,
        vendor_id: vendorId,
        status: o.status,
        payment_status: o.paymentStatus,
        total_amount: o.totalAmount,
        customer: {
          name: o.customer?.name,
          city: o.customer?.city,
        },
        items: o.items?.map((i) => ({
          sku: i.sku,
          title: i.title,
          quantity: i.quantity,
          price: i.unitPrice,
        })),
        created_at: o.orderedAt,
      })),
      total_count: orders.length,
      page: 1,
      per_page: 50,
    });
  } catch (err: any) {
    if (err instanceof MarketplaceProviderError) {
      return NextResponse.json({ error: err.structured.message, message: err.structured.messageFa }, { status: err.status });
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
