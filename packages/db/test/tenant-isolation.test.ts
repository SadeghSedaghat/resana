import { describe, it, expect, beforeEach } from 'vitest';
import { createScopedDAL, MemoryScopedDAL, TenantAccessDeniedError } from '../src';
import { ChannelType, ListingStatus, SyncJobType } from '@prisma/client';

describe('Tenant Isolation Tests (Multi-tenant Security)', () => {
  const SELLER_A_ID = 'seller-a-id-123';
  const SELLER_B_ID = 'seller-b-id-456';

  let dalA: MemoryScopedDAL;
  let dalB: MemoryScopedDAL;

  beforeEach(() => {
    process.env.ENCRYPTION_KEY = '64e7c3b9a1d2e5f80123456789abcdef0123456789abcdef0123456789abcdef';
    dalA = new MemoryScopedDAL(SELLER_A_ID);
    dalB = new MemoryScopedDAL(SELLER_B_ID);
  });

  it('proves Seller B cannot read Seller A products', async () => {
    // Seller A creates a product
    const productA = await dalA.createProduct({
      title: 'محصول اختصاصی فروشنده الف',
      description: 'توضیحات محرمانه و اختصاصی برای فروشنده الف',
      basePrice: 1_200_000,
      categoryId: 'cat-digital',
      images: [
        { key: 'a-1.jpg', url: 'https://example.com/a1.jpg', order: 0, isPrimary: true },
      ],
    });

    expect(productA.id).toBeDefined();

    // Seller A can read it
    const readByA = await dalA.getProductById(productA.id);
    expect(readByA).not.toBeNull();
    expect(readByA?.title).toBe('محصول اختصاصی فروشنده الف');

    // Seller B list query will NOT include Seller A product
    const sellerBProducts = await dalB.getProducts();
    expect(sellerBProducts.some((p) => p.id === productA.id)).toBe(false);

    // Direct IDOR attempt by Seller B throws TenantAccessDeniedError
    await expect(dalB.getProductById(productA.id)).rejects.toThrow(TenantAccessDeniedError);
  });

  it('proves Seller B cannot update or delete Seller A products', async () => {
    const productA = await dalA.createProduct({
      title: 'محصول غیرقابل دستکاری الف',
      description: 'توضیحات تست ایزولاسیون مستاجر',
      basePrice: 500_000,
      categoryId: 'cat-home',
      images: [
        { key: 'h-1.jpg', url: 'https://example.com/h1.jpg', order: 0, isPrimary: true },
      ],
    });

    // IDOR update attempt
    await expect(
      dalB.updateProduct(productA.id, { title: 'عنوان دستکاری شده توسط ب' })
    ).rejects.toThrow(TenantAccessDeniedError);

    // IDOR delete attempt
    await expect(dalB.deleteProduct(productA.id)).rejects.toThrow(TenantAccessDeniedError);

    // Verify product remained unchanged
    const unchanged = await dalA.getProductById(productA.id);
    expect(unchanged?.title).toBe('محصول غیرقابل دستکاری الف');
  });

  it('proves Seller B cannot view Seller A channel credentials or accounts', async () => {
    await dalA.connectChannel(ChannelType.DIGIKALA, {
      apiKey: 'secret-api-token-seller-a',
      sellerCenterId: 'dk-seller-a',
    });

    const accountsB = await dalB.getChannelAccounts();
    expect(accountsB).toHaveLength(0);

    const decryptedByB = await dalB.getDecryptedCredentials(ChannelType.DIGIKALA);
    expect(decryptedByB).toBeNull();
  });

  it('proves Seller B cannot read or create sync jobs/logs for Seller A listings', async () => {
    const productA = await dalA.createProduct({
      title: 'محصول همگام‌سازی الف',
      description: 'تست ایزولاسیون صف و جاب‌های همگام‌سازی',
      basePrice: 850_000,
      categoryId: 'cat-fashion',
      images: [
        { key: 'f-1.jpg', url: 'https://example.com/f1.jpg', order: 0, isPrimary: true },
      ],
    });

    const listingA = await dalA.upsertListing(productA.id, ChannelType.DIGIKALA, {
      status: ListingStatus.LIVE,
      channelListingId: 'DK-100200',
    });

    // IDOR: Seller B tries to create a job on Seller A's listing
    await expect(
      dalB.createSyncJob(listingA.id, SyncJobType.UPDATE, { price: 900_000 }, 'idemp-key-b')
    ).rejects.toThrow(TenantAccessDeniedError);

    // IDOR: Seller B tries to view logs of Seller A's listing
    await expect(dalB.getSyncLogs(listingA.id)).rejects.toThrow(TenantAccessDeniedError);
  });
});
