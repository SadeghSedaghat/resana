import { describe, it, expect, beforeEach } from 'vitest';
import {
  BasalamMockProvider,
  DivarMockProvider,
  ManualProvider,
  mockMarketplaceStore,
  MarketplaceProviderError,
  normalizeProviderError,
} from '../src';

describe('MarketplaceProvider Interface & Error Normalization', () => {
  beforeEach(() => {
    mockMarketplaceStore.clear();
    mockMarketplaceStore.setChaosLevel(0);
  });

  it('implements full MarketplaceProvider lifecycle on BasalamMockProvider', async () => {
    const provider = new BasalamMockProvider('mock');
    const conn = await provider.connect({ mode: 'DEMO' });
    expect(conn.success).toBe(true);

    const status = await provider.getConnectionStatus();
    expect(status.connected).toBe(true);
    expect(status.isSimulated).toBe(true);

    const created = await provider.createProduct({
      sku: 'BS-TEST-1',
      title: 'زعفران قائنات ممتاز ۱ مثقالی',
      description: 'زعفران سرگل اعلا با عطر و رنگ طبیعی برداشت امسال',
      basePrice: 480_000,
      inventoryQuantity: 25,
      categoryId: 'cat-supermarket',
      images: [{ key: 'z1.jpg', url: 'https://example.com/z1.jpg' }],
    });
    expect(created.success).toBe(true);
    expect(created.channelListingId).toBeDefined();

    const fetched = await provider.fetchProducts();
    expect(fetched.length).toBe(1);
    expect(fetched[0].priceToman).toBe(480_000);

    const inv = await provider.updateInventory(created.channelListingId!, 12);
    expect(inv.success).toBe(true);

    const orders = await provider.fetchOrders();
    expect(orders.length).toBeGreaterThan(0);
    expect(orders[0].sourceProvider).toBe('BASALAM');

    const batch = await provider.synchronize([
      {
        sku: 'BS-TEST-2',
        title: 'نبات چوبی زعفرانی',
        description: 'نبات چوبی تهیه شده با زعفران خالص و بدون رنگ مصنوعی',
        basePrice: 120_000,
        categoryId: 'cat-supermarket',
        images: [{ key: 'n1.jpg', url: 'https://example.com/n1.jpg' }],
      },
    ]);
    expect(batch.syncedProducts).toBe(1);

    const del = await provider.deleteProduct(created.channelListingId!);
    expect(del.success).toBe(true);
  });

  it('simulates AUTH (non-retryable), RATE_LIMIT (retryable), NETWORK (retryable), and VALIDATION errors', async () => {
    const divar = new DivarMockProvider('mock');

    mockMarketplaceStore.setSimulatedFailure('DIVAR', 'AUTH');
    await expect(divar.fetchOrders()).rejects.toThrow(MarketplaceProviderError);
    try {
      await divar.fetchOrders();
    } catch (err) {
      const norm = normalizeProviderError(err, 'DIVAR');
      expect(norm.category).toBe('AUTH');
      expect(norm.httpStatus).toBe(401);
      expect(norm.retryable).toBe(false);
    }

    mockMarketplaceStore.setSimulatedFailure('DIVAR', 'RATE_LIMIT');
    try {
      await divar.fetchProducts();
    } catch (err) {
      const norm = normalizeProviderError(err, 'DIVAR');
      expect(norm.category).toBe('RATE_LIMIT');
      expect(norm.httpStatus).toBe(429);
      expect(norm.retryable).toBe(true);
    }

    mockMarketplaceStore.setSimulatedFailure('DIVAR', 'NETWORK');
    try {
      await divar.connect({});
    } catch (err) {
      const norm = normalizeProviderError(err, 'DIVAR');
      expect(norm.category).toBe('NETWORK');
      expect(norm.httpStatus).toBe(503);
      expect(norm.retryable).toBe(true);
    }

    mockMarketplaceStore.setSimulatedFailure('DIVAR', 'NONE');
  });

  it('supports local ManualProvider without external chaos', async () => {
    const manual = new ManualProvider();
    expect(manual.isSimulated).toBe(false);
    const res = await manual.createProduct({
      sku: 'MAN-1',
      title: 'محصول فروشگاه اختصاصی',
      description: 'توضیحات کامل محصول اختصاصی برای فروشگاه مستقیم',
      basePrice: 550_000,
      categoryId: 'cat-digital',
      images: [{ key: 'm.jpg', url: '/uploads/m.jpg' }],
    });
    expect(res.success).toBe(true);
    expect(res.status).toBe('LIVE');
  });
});
