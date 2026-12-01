import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { DEMO_ACCOUNTS } from '@resana/shared';
import { mockMarketplaceStore } from '@resana/adapters';

// Dynamic session mock so we can switch between OWNER (Org A), VIEWER (Org A), and OTHER_TENANT (Org B)
let mockCurrentUser: any = {
  id: 'seller-demo-uuid-1',
  userId: DEMO_ACCOUNTS.OWNER.id,
  organizationId: 'seller-demo-uuid-1',
  organizationName: DEMO_ACCOUNTS.OWNER.organizationName,
  email: DEMO_ACCOUNTS.OWNER.email,
  name: DEMO_ACCOUNTS.OWNER.name,
  storeName: DEMO_ACCOUNTS.OWNER.organizationName,
  role: 'OWNER',
  organizations: [
    {
      organizationId: 'seller-demo-uuid-1',
      organizationName: DEMO_ACCOUNTS.OWNER.organizationName,
      slug: 'rasana-electronics',
      role: 'OWNER',
    },
  ],
};

vi.mock('@/lib/session', async () => {
  const actual = await vi.importActual<any>('@/lib/session');
  const { hasPermission } = await import('@resana/shared');
  const { NextResponse } = await import('next/server');

  return {
    ...actual,
    getCurrentSeller: vi.fn(async () => mockCurrentUser),
    requireApiPermission: vi.fn(async (permission: any) => {
      if (!mockCurrentUser) {
        return { errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
      }
      if (!hasPermission(mockCurrentUser.role, permission)) {
        return { errorResponse: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
      }
      return { ctx: mockCurrentUser };
    }),
  };
});

import * as productsRoute from '../app/api/products/route';
import * as productDetailRoute from '../app/api/products/[id]/route';
import * as importRoute from '../app/api/products/import/route';
import * as exportRoute from '../app/api/products/export/route';
import * as aiGenRoute from '../app/api/ai/generate-description/route';
import * as aiDecisionRoute from '../app/api/ai/history/[id]/route';
import * as connectDemoRoute from '../app/api/integrations/[provider]/connect-demo/route';
import * as syncProviderRoute from '../app/api/integrations/[provider]/sync/route';
import * as simFailRoute from '../app/api/integrations/[provider]/simulate-failure/route';
import * as syncJobsRoute from '../app/api/sync/jobs/route';
import * as syncRetryRoute from '../app/api/sync/jobs/[id]/retry/route';
import * as ordersRoute from '../app/api/orders/route';
import * as orderDetailRoute from '../app/api/orders/[id]/route';

function jsonReq(url: string, method: string, body?: unknown): NextRequest {
  return new NextRequest(new URL(url, 'http://localhost:3000'), {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe('Rasana End-to-End API Integration Scenarios (Scenarios 1-4)', () => {
  beforeEach(() => {
    mockMarketplaceStore.clear();
    mockMarketplaceStore.setChaosLevel(0);
    mockCurrentUser = {
      id: 'seller-demo-uuid-1',
      userId: DEMO_ACCOUNTS.OWNER.id,
      organizationId: 'seller-demo-uuid-1',
      organizationName: DEMO_ACCOUNTS.OWNER.organizationName,
      email: DEMO_ACCOUNTS.OWNER.email,
      name: DEMO_ACCOUNTS.OWNER.name,
      storeName: DEMO_ACCOUNTS.OWNER.organizationName,
      role: 'OWNER',
      organizations: [],
    };
  });

  it('Scenario 1: Create product -> Edit product -> Generate AI content (Demo) -> Save to product', async () => {
    const createRes = await productsRoute.POST(
      jsonReq('http://localhost:3000/api/products', 'POST', {
        sku: `E2E-SKU-${Date.now()}`,
        title: 'موس بی‌سیم حرفه‌ای گیمینگ',
        description: 'موس بی‌سیم سبک وزن با حسگر اپتیکال دقیق و باتری قابل شارژ',
        basePrice: 1_950_000,
        inventoryQuantity: 15,
        categoryId: 'cat-digital',
        images: [{ key: 'm1.jpg', url: '/uploads/m1.jpg', order: 0, isPrimary: true }],
      })
    );
    expect(createRes.status).toBe(201);
    const { product } = await createRes.json();

    // Edit product
    const patchRes = await productDetailRoute.PATCH(
      jsonReq(`http://localhost:3000/api/products/${product.id}`, 'PATCH', {
        basePrice: 2_100_000,
      }),
      { params: { id: product.id } }
    );
    expect(patchRes.status).toBe(200);
    const patched = await patchRes.json();
    expect(patched.product.basePrice).toBe(2_100_000);

    // Generate AI content in Demo mode
    const aiRes = await aiGenRoute.POST(
      jsonReq('http://localhost:3000/api/ai/generate-description', 'POST', {
        productId: product.id,
        title: product.title,
        description: product.description,
        categoryId: 'cat-digital',
        taskType: 'OPTIMIZE_MARKETPLACE',
      })
    );
    expect(aiRes.status).toBe(200);
    const aiJson = await aiRes.json();
    expect(aiJson.result.providerMode).toBe('DEMO');
    expect(aiJson.result.suggestedTitles.length).toBeGreaterThan(0);

    // Accept & save AI output to product
    const saveAiRes = await aiDecisionRoute.PATCH(
      jsonReq(`http://localhost:3000/api/ai/history/${aiJson.generationId}`, 'PATCH', {
        decision: 'ACCEPTED',
        editedTitle: 'موس بی‌سیم حرفه‌ای گیمینگ نسخه پیشرفته',
        editedDescription: aiJson.result.generatedDescription,
        applyToProduct: true,
      }),
      { params: { id: aiJson.generationId } }
    );
    expect(saveAiRes.status).toBe(200);
    const saveAiJson = await saveAiRes.json();
    expect(saveAiJson.product.title).toBe('موس بی‌سیم حرفه‌ای گیمینگ نسخه پیشرفته');
  });

  it('Scenario 2: Activate Basalam demo -> Sync -> Trigger simulated failure -> Retry failed job', async () => {
    const connRes = await connectDemoRoute.POST(
      jsonReq('http://localhost:3000/api/integrations/BASALAM/connect-demo', 'POST'),
      { params: { provider: 'BASALAM' } }
    );
    expect(connRes.status).toBe(200);

    // Trigger simulated network failure on BASALAM
    await simFailRoute.POST(
      jsonReq('http://localhost:3000/api/integrations/BASALAM/simulate-failure', 'POST', {
        mode: 'NETWORK',
      }),
      { params: { provider: 'BASALAM' } }
    );

    const failSyncRes = await syncProviderRoute.POST(
      jsonReq('http://localhost:3000/api/integrations/BASALAM/sync', 'POST'),
      { params: { provider: 'BASALAM' } }
    );
    const failSyncData = await failSyncRes.json();
    expect(failSyncData.failed).toBeGreaterThan(0);

    // Inspect sync jobs history
    const jobsRes = await syncJobsRoute.GET(
      new NextRequest(new URL('http://localhost:3000/api/sync/jobs?provider=BASALAM&status=FAILED'))
    );
    const jobsData = await jobsRes.json();
    expect(jobsData.jobs.length).toBeGreaterThan(0);
    const failedJobId = jobsData.jobs[0].id;

    // Clear simulated failure and retry
    await simFailRoute.POST(
      jsonReq('http://localhost:3000/api/integrations/BASALAM/simulate-failure', 'POST', {
        mode: 'NONE',
      }),
      { params: { provider: 'BASALAM' } }
    );

    const retryRes = await syncRetryRoute.POST(
      jsonReq(`http://localhost:3000/api/sync/jobs/${failedJobId}/retry`, 'POST'),
      { params: { id: failedJobId } }
    );
    expect(retryRes.status).toBe(200);
    const retryData = await retryRes.json();
    expect(retryData.job.status).toBe('COMPLETED');
  });

  it('Scenario 3: Import CSV (preview + validation report + commit) -> Export CSV & XLSX', async () => {
    const sku1 = `CSV-OK-${Date.now()}`;
    const csvContent =
      'sku,title,description,basePrice,inventoryQuantity,categoryId\n' +
      `${sku1},اسپیکر بلوتوث قابل حمل ضدآب,اسپیکر قابل حمل با صدای استریو شفاف و باتری ۱۲ ساعته,1850000,8,cat-digital\n` +
      'bad sku,ک,کوتاه,-100,-2,cat-digital\n';

    const file1 = new File([csvContent], 'products.csv', { type: 'text/csv' });
    const fdPreview = new FormData();
    fdPreview.append('file', file1);
    fdPreview.append('action', 'preview');

    const prevRes = await importRoute.POST(
      new NextRequest(new URL('http://localhost:3000/api/products/import'), {
        method: 'POST',
        body: fdPreview,
      })
    );
    expect(prevRes.status).toBe(200);
    const prevJson = await prevRes.json();
    expect(prevJson.totalRows).toBe(2);
    expect(prevJson.validRows).toBe(1);
    expect(prevJson.failedRows).toBe(1);

    const fdCommit = new FormData();
    fdCommit.append('file', new File([csvContent], 'products.csv', { type: 'text/csv' }));
    fdCommit.append('action', 'commit');

    const commitRes = await importRoute.POST(
      new NextRequest(new URL('http://localhost:3000/api/products/import'), {
        method: 'POST',
        body: fdCommit,
      })
    );
    expect(commitRes.status).toBe(200);
    const commitJson = await commitRes.json();
    expect(commitJson.importJob.importedRows).toBe(1);

    // Export CSV
    const csvExpRes = await exportRoute.GET(
      new NextRequest(new URL('http://localhost:3000/api/products/export?format=csv'))
    );
    expect(csvExpRes.status).toBe(200);
    const exportedCsv = await csvExpRes.text();
    expect(exportedCsv).toContain(sku1);

    // Export XLSX
    const xlsxExpRes = await exportRoute.GET(
      new NextRequest(new URL('http://localhost:3000/api/products/export?format=xlsx'))
    );
    expect(xlsxExpRes.status).toBe(200);
    const xlsxBuf = Buffer.from(await xlsxExpRes.arrayBuffer());
    expect(xlsxBuf[0]).toBe(0x50);
    expect(xlsxBuf[1]).toBe(0x4b);
  });

  it('Scenario 4: Cross-tenant isolation & RBAC permission enforcement', async () => {
    // Org A creates a product
    const resA = await productsRoute.POST(
      jsonReq('http://localhost:3000/api/products', 'POST', {
        sku: `TENANT-A-${Date.now()}`,
        title: 'کالای محرمانه سازمان الف',
        description: 'توضیحات اختصاصی سازمان الف برای آزمون ایزولاسیون',
        basePrice: 750_000,
        inventoryQuantity: 5,
        categoryId: 'cat-digital',
        images: [{ key: 'ta.jpg', url: '/uploads/ta.jpg', order: 0, isPrimary: true }],
      })
    );
    const { product: prodA } = await resA.json();

    // Viewer in Org A cannot mutate
    mockCurrentUser = { ...mockCurrentUser, role: 'VIEWER' };
    const viewerCreate = await productsRoute.POST(
      jsonReq('http://localhost:3000/api/products', 'POST', {
        sku: 'VIEWER-FAIL',
        title: 'تست ناظر',
        description: 'توضیحات تست ناظر',
        basePrice: 100000,
        categoryId: 'cat-digital',
        images: [{ key: 'v.jpg', url: '/uploads/v.jpg', order: 0, isPrimary: true }],
      })
    );
    expect(viewerCreate.status).toBe(403);

    // User from Organization B cannot read, edit, or delete Org A's product
    mockCurrentUser = {
      id: DEMO_ACCOUNTS.OTHER_TENANT.organizationId,
      userId: DEMO_ACCOUNTS.OTHER_TENANT.id,
      organizationId: DEMO_ACCOUNTS.OTHER_TENANT.organizationId,
      organizationName: DEMO_ACCOUNTS.OTHER_TENANT.organizationName,
      email: DEMO_ACCOUNTS.OTHER_TENANT.email,
      name: DEMO_ACCOUNTS.OTHER_TENANT.name,
      storeName: DEMO_ACCOUNTS.OTHER_TENANT.organizationName,
      role: 'OWNER',
      organizations: [],
    };

    const crossGet = await productDetailRoute.GET(
      new NextRequest(new URL(`http://localhost:3000/api/products/${prodA.id}`)),
      { params: { id: prodA.id } }
    );
    expect(crossGet.status).toBe(403);

    const crossDelete = await productDetailRoute.DELETE(
      new NextRequest(new URL(`http://localhost:3000/api/products/${prodA.id}`), { method: 'DELETE' }),
      { params: { id: prodA.id } }
    );
    expect(crossDelete.status).toBe(403);

    // Cross-tenant orders check
    mockCurrentUser.organizationId = 'seller-demo-uuid-1';
    mockCurrentUser.id = 'seller-demo-uuid-1';
    const ordersRes = await ordersRoute.GET(new NextRequest(new URL('http://localhost:3000/api/orders')));
    let { orders } = await ordersRes.json();
    if (!orders || orders.length === 0) {
      await ordersRoute.POST(
        jsonReq('http://localhost:3000/api/orders', 'POST', {
          sourceProvider: 'BASALAM',
          customerName: 'مشتری تست ایزولاسیون',
          customerPhone: '09120001122',
          customerCity: 'تهران',
          shippingAddress: 'تهران، خیابان آزادی',
          shippingMethod: 'پست پیشتاز',
          paymentStatus: 'PAID',
          items: [
            {
              productId: prodA.id,
              sku: prodA.sku,
              title: prodA.title,
              quantity: 1,
              unitPrice: prodA.basePrice,
            },
          ],
        })
      );
      const refetch = await ordersRoute.GET(new NextRequest(new URL('http://localhost:3000/api/orders')));
      orders = (await refetch.json()).orders;
    }
    const orgAOrderId = orders[0].id;

    mockCurrentUser.organizationId = DEMO_ACCOUNTS.OTHER_TENANT.organizationId;
    mockCurrentUser.id = DEMO_ACCOUNTS.OTHER_TENANT.organizationId;
    const crossOrderGet = await orderDetailRoute.GET(
      new NextRequest(new URL(`http://localhost:3000/api/orders/${orgAOrderId}`)),
      { params: { id: orgAOrderId } }
    );
    expect(crossOrderGet.status).toBe(403);
  });
});
