import { NextRequest, NextResponse } from 'next/server';
import { requireApiPermission } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import { generateCsv, generateXlsx } from '@resana/shared';

export async function GET(req: NextRequest) {
  const auth = await requireApiPermission('products:export');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const format = (searchParams.get('format') || 'csv').toLowerCase();

  const dal = createScopedDAL(auth.ctx.organizationId);
  const products = await dal.getProducts();

  const headers = [
    'sku',
    'title',
    'description',
    'basePrice',
    'originalPrice',
    'inventoryQuantity',
    'categoryId',
    'status',
    'imageUrl',
  ];

  const rows = products.map((p) => ({
    sku: p.sku,
    title: p.title,
    description: p.description,
    basePrice: p.basePrice,
    originalPrice: p.originalPrice ?? '',
    inventoryQuantity: p.inventoryQuantity,
    categoryId: p.categoryId,
    status: p.status,
    imageUrl: p.images?.[0]?.url || '',
  }));

  await dal.addActivityLog({
    actorId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    action: 'PRODUCTS_EXPORTED',
    resource: 'Product',
    metadata: { format: format.toUpperCase(), count: rows.length },
  });

  if (format === 'xlsx') {
    const xlsxBuffer = generateXlsx(headers, rows, 'RasanaProducts');
    return new NextResponse(new Uint8Array(xlsxBuffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="rasana-products.xlsx"',
      },
    });
  }

  const csvString = generateCsv(headers, rows);
  return new NextResponse(csvString, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="rasana-products.csv"',
    },
  });
}
