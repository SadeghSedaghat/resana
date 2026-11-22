import { describe, it, expect, beforeEach } from 'vitest';
import { processSyncJob } from '../src/processor';
import { circuitBreaker } from '../src/circuit-breaker';
import { MemoryScopedDAL, setDefaultDALDriver, ListingStatus } from '@resana/db';
import { mockMarketplaceStore } from '@resana/adapters';

describe('Worker Queue Processor, Idempotency & Circuit Breaker', () => {
  const sellerId = 'seller-test-worker-1';
  let dal: MemoryScopedDAL;

  beforeEach(() => {
    setDefaultDALDriver('memory');
    circuitBreaker.reset();
    mockMarketplaceStore.clear();
    mockMarketplaceStore.setChaosLevel(0); // Zero chaos for predictable tests
    dal = new MemoryScopedDAL(sellerId);
  });

  it('processes a CREATE job and updates listing status to LIVE for Basalam', async () => {
    const product = await dal.createProduct({
      title: 'محصول تستی باسلام ورکر',
      description: 'توضیحات تست پردازش صف',
      basePrice: 400_000,
      categoryId: 'cat-digital',
      images: [{ key: 'img-1.jpg', url: 'https://example.com/1.jpg', order: 0, isPrimary: true }],
    });

    const listing = await dal.upsertListing(product.id, 'BASALAM', {
      status: ListingStatus.QUEUED,
    });

    const result = await processSyncJob({
      sellerId,
      listingId: listing.id,
      productId: product.id,
      channel: 'BASALAM',
      type: 'CREATE',
      payload: {
        title: product.title,
        description: product.description,
        basePrice: product.basePrice,
        categoryId: product.categoryId,
        images: product.images,
      },
      idempotencyKey: 'idemp-worker-test-1',
    });

    expect(result.success).toBe(true);
    expect(result.status).toBe('LIVE');

    const updatedListing = await dal.getListingById(listing.id);
    expect(updatedListing?.status).toBe('LIVE');
    expect(updatedListing?.channelListingId).toMatch(/^BS-\d+/);

    const logs = await dal.getSyncLogs(listing.id);
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].message).toContain('باسلام');
  });

  it('circuit breaker opens after consecutive failures and prevents further calls', () => {
    const channel = 'DIGIKALA';
    expect(circuitBreaker.getState(channel)).toBe('CLOSED');

    circuitBreaker.recordFailure(channel);
    circuitBreaker.recordFailure(channel);
    circuitBreaker.recordFailure(channel);
    circuitBreaker.recordFailure(channel);

    expect(circuitBreaker.getState(channel)).toBe('OPEN');

    // Trying to check should throw Circuit Breaker OPEN error
    expect(() => {
      circuitBreaker.check(channel);
    }).toThrow('Circuit Breaker OPEN');
  });

  it('circuit breaker resets to CLOSED on successful call', () => {
    const channel = 'BASALAM';
    circuitBreaker.recordFailure(channel);
    expect(circuitBreaker.getState(channel)).toBe('CLOSED'); // below threshold (4)

    circuitBreaker.recordSuccess(channel);
    expect(circuitBreaker.getState(channel)).toBe('CLOSED');
  });
});
