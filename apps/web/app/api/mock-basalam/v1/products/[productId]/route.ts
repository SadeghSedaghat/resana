import { NextRequest, NextResponse } from 'next/server';
import { basalamMockServer, MarketplaceProviderError } from '@resana/adapters';

// Mirrors PATCH / GET https://openapi.basalam.com/v1/products/{product_id}
export async function GET(_req: NextRequest, { params }: { params: { productId: string } }) {
  const productId = Number(params.productId);
  const item = basalamMockServer.getProductById(productId);
  if (!item) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
  return NextResponse.json(item, { status: 200 });
}

export async function PATCH(req: NextRequest, { params }: { params: { productId: string } }) {
  try {
    const authHeader = req.headers.get('authorization');
    const productId = Number(params.productId);
    const body = await req.json();

    const updated = basalamMockServer.updateProduct(authHeader, productId, {
      name: body.name,
      description: body.description,
      primary_price: body.primary_price !== undefined ? Number(body.primary_price) : undefined,
      stock: body.stock !== undefined ? Number(body.stock) : undefined,
      preparation_days: body.preparation_days !== undefined ? Number(body.preparation_days) : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 });
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (err: any) {
    if (err instanceof MarketplaceProviderError) {
      return NextResponse.json({ error: err.structured.message, message: err.structured.messageFa }, { status: err.status });
    }
    return NextResponse.json({ error: err.message || 'Bad Request' }, { status: 400 });
  }
}
