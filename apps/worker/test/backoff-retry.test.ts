import { describe, it, expect } from 'vitest';
import { calculateBackoffDelayMs, runWithExponentialBackoff } from '../src/processor';
import { MarketplaceProviderError } from '@resana/adapters';

describe('Synchronization Exponential Backoff & Retry Classification', () => {
  it('computes exponential backoff delays bounded at 30s', () => {
    expect(calculateBackoffDelayMs(1, 1000)).toBe(1000);
    expect(calculateBackoffDelayMs(2, 1000)).toBe(2000);
    expect(calculateBackoffDelayMs(3, 1000)).toBe(4000);
    expect(calculateBackoffDelayMs(10, 1000)).toBe(30000);
  });

  it('retries retryable transient failures and succeeds on attempt 3', async () => {
    let count = 0;
    const { result, attempts } = await runWithExponentialBackoff(
      async () => {
        count++;
        if (count < 3) {
          throw new MarketplaceProviderError({
            provider: 'BASALAM',
            code: 'SERVICE_UNAVAILABLE',
            category: 'NETWORK',
            httpStatus: 503,
            retryable: true,
            message: '503',
            messageFa: 'خطای موقت ۵۰۳',
          });
        }
        return 'OK';
      },
      {
        maxAttempts: 3,
        baseDelayMs: 5,
        shouldRetry: (err) => !(err instanceof MarketplaceProviderError) || err.retryable,
      }
    );

    expect(result).toBe('OK');
    expect(attempts).toBe(3);
  });

  it('does NOT retry non-retryable AUTH errors', async () => {
    let calls = 0;
    await expect(
      runWithExponentialBackoff(
        async () => {
          calls++;
          throw new MarketplaceProviderError({
            provider: 'DIVAR',
            code: 'AUTH_FAILED',
            category: 'AUTH',
            httpStatus: 401,
            retryable: false,
            message: '401',
            messageFa: 'توکن نامعتبر',
          });
        },
        {
          maxAttempts: 3,
          baseDelayMs: 5,
          shouldRetry: (err) => !(err instanceof MarketplaceProviderError) || err.retryable,
        }
      )
    ).rejects.toThrow('توکن نامعتبر');
    expect(calls).toBe(1);
  });
});
