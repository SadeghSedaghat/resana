import { NextRequest, NextResponse } from 'next/server';
import { basalamMockServer, MarketplaceProviderError } from '@resana/adapters';

// Mirrors Step 2 of SalamAPI product creation:
// GET & POST https://openapi.basalam.com/v1/vendors/{vendor_id}/products
export async function GET(req: NextRequest, { params }: { params: { vendorId: string } }) {
  try {
    const authHeader = req.headers.get('authorization');
    const vendorId = Number(params.vendorId);
    const list = basalamMockServer.getVendorProducts(authHeader, vendorId);
    return NextResponse.json(list, { status: 200 });
  } catch (err: any) {
    if (err instanceof MarketplaceProviderError) {
      return NextResponse.json({ error: err.structured.message, message: err.structured.messageFa }, { status: err.status });
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { vendorId: string } }) {
  try {
    const authHeader = req.headers.get('authorization');
    const vendorId = Number(params.vendorId);
    const body = await req.json();

    if (!body.name || !body.photo || !body.primary_price) {
      return NextResponse.json(
        { error: 'validation_error', message: 'فیلدهای name، photo و primary_price الزامی هستند.' },
        { status: 422 }
      );
    }

    const created = basalamMockServer.createVendorProduct(authHeader, vendorId, {
      name: String(body.name),
      photo: Number(body.photo),
      photos: Array.isArray(body.photos) ? body.photos.map(Number) : [Number(body.photo)],
      brief: body.brief ? String(body.brief) : undefined,
      description: String(body.description || body.brief || body.name),
      preparation_days: body.preparation_days !== undefined ? Number(body.preparation_days) : 2,
      weight: body.weight !== undefined ? Number(body.weight) : 500,
      package_weight: body.package_weight !== undefined ? Number(body.package_weight) : 600,
      primary_price: Number(body.primary_price),
      stock: body.stock !== undefined ? Number(body.stock) : 1,
      sku: body.sku ? String(body.sku) : undefined,
      category_id: body.category_id ? String(body.category_id) : undefined,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    if (err instanceof MarketplaceProviderError) {
      return NextResponse.json({ error: err.structured.message, message: err.structured.messageFa }, { status: err.status });
    }
    return NextResponse.json({ error: err.message || 'Bad Request' }, { status: 400 });
  }
}
