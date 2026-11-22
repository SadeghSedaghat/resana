import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryScopedDAL, globalMemoryStore, loadStoreFromDisk, saveStoreToDisk } from '../src/dal/memory';

describe('Data Persistence across reloads and refreshes', () => {
  const sellerId = 'seller-demo-uuid-1';
  const dal = new MemoryScopedDAL(sellerId);

  it('persists newly created products across module reload / browser refresh', async () => {
    // 1. Create a product
    const created = await dal.createProduct({
      title: 'محصول تستی ماندگار بعد از رفرش',
      description: 'این محصول باید بعد از رفرش و ریستارت ماژول نیز در دیتابیس بماند.',
      basePrice: 15_000_000,
      categoryId: 'cat-digital',
      images: [
        { key: 'test-1.jpg', url: '/uploads/test-1.jpg', order: 0, isPrimary: true },
      ],
    });

    expect(created.id).toBeDefined();

    // 2. Simulate server worker/process memory flush (e.g. Next.js refresh or hot-reload)
    globalMemoryStore.products.clear();
    globalMemoryStore.images.clear();

    // 3. Re-read through DAL
    const refreshedDal = new MemoryScopedDAL(sellerId);
    const products = await refreshedDal.getProducts();

    // 4. Verify product is preserved
    const found = products.find((p) => p.id === created.id);
    expect(found).toBeDefined();
    expect(found?.title).toBe('محصول تستی ماندگار بعد از رفرش');
    expect(found?.basePrice).toBe(15_000_000);
    expect(found?.images).toHaveLength(1);
    expect(found?.images[0].url).toBe('/uploads/test-1.jpg');
  });
});
