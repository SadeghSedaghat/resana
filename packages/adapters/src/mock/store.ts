import { ChannelType, ListingStatusEnum } from '@resana/shared';
import { MarketplaceProviderError } from '../errors';

export type SimulatedFailureMode = 'NONE' | 'AUTH' | 'RATE_LIMIT' | 'NETWORK' | 'VALIDATION';

export interface MockListingItem {
  channelListingId: string;
  channel: ChannelType;
  sku?: string;
  title: string;
  description: string;
  channelPrice: number; // In channel currency (Rial for Digikala, Toman for Basalam/Divar/Manual)
  currency: 'RIAL' | 'TOMAN';
  inventoryQuantity?: number;
  images: string[];
  status: ListingStatusEnum;
  rejectionReason?: string;
  submittedAt: Date;
  reviewedAt?: Date;
  expiresAt?: Date;
  reviewDelayMs?: number;
}

export interface MockChaosConfig {
  chaosLevel: number; // 0.0 to 1.0 (default 0.15 = 15% transient 503)
  forceReject: boolean;
  rateLimitEnabled: boolean;
  minLatencyMs: number;
  maxLatencyMs: number;
  simulatedFailures: Partial<Record<ChannelType, SimulatedFailureMode>>;
}

class MockMarketplaceStore {
  private listings: Map<string, MockListingItem> = new Map();
  private requestCounts: Map<string, { count: number; resetAt: number }> = new Map();
  private connectedProviders: Set<ChannelType> = new Set(['BASALAM', 'DIVAR', 'DIGIKALA', 'MANUAL']);

  public config: MockChaosConfig = {
    chaosLevel: 0,
    forceReject: false,
    rateLimitEnabled: true,
    minLatencyMs: 120,
    maxLatencyMs: 650,
    simulatedFailures: {},
  };

  constructor() {
    if (process.env.MOCK_CHAOS_LEVEL) {
      this.config.chaosLevel = parseFloat(process.env.MOCK_CHAOS_LEVEL) || 0;
    }
    if (process.env.MOCK_FORCE_REJECT === 'true') {
      this.config.forceReject = true;
    }
  }

  public setChaosLevel(level: number) {
    this.config.chaosLevel = Math.max(0, Math.min(1, level));
  }

  public setForceReject(force: boolean) {
    this.config.forceReject = force;
  }

  public setSimulatedFailure(channel: ChannelType, mode: SimulatedFailureMode) {
    if (mode === 'NONE') {
      delete this.config.simulatedFailures[channel];
    } else {
      this.config.simulatedFailures[channel] = mode;
    }
  }

  public setConnected(channel: ChannelType, connected: boolean) {
    if (connected) {
      this.connectedProviders.add(channel);
    } else {
      this.connectedProviders.delete(channel);
    }
  }

  public isConnected(channel: ChannelType): boolean {
    return this.connectedProviders.has(channel);
  }

  public async simulateLatency(skip: boolean = false): Promise<void> {
    if (skip || process.env.NODE_ENV === 'test') return;
    const { minLatencyMs, maxLatencyMs } = this.config;
    const delay = Math.floor(Math.random() * (maxLatencyMs - minLatencyMs + 1)) + minLatencyMs;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  public checkChaos(channel: ChannelType): void {
    // Deterministic failure injection takes precedence (works in tests too!)
    const injected = this.config.simulatedFailures[channel];
    if (injected && injected !== 'NONE') {
      if (injected === 'AUTH') {
        throw new MarketplaceProviderError({
          provider: channel,
          code: 'AUTH_FAILED',
          category: 'AUTH',
          httpStatus: 401,
          retryable: false,
          message: `Simulated 401 Unauthorized from ${channel}`,
          messageFa: `خطای احراز هویت شبیه‌سازی‌شده (401) در ${channel}: کلید دسترسی منقضی یا نامعتبر است.`,
        });
      }
      if (injected === 'RATE_LIMIT') {
        throw new MarketplaceProviderError({
          provider: channel,
          code: 'RATE_LIMITED',
          category: 'RATE_LIMIT',
          httpStatus: 429,
          retryable: true,
          message: `Simulated 429 Too Many Requests from ${channel}`,
          messageFa: `خطای محدودیت نرخ درخواست شبیه‌سازی‌شده (429) در ${channel}.`,
        });
      }
      if (injected === 'NETWORK') {
        throw new MarketplaceProviderError({
          provider: channel,
          code: 'SERVICE_UNAVAILABLE',
          category: 'NETWORK',
          httpStatus: 503,
          retryable: true,
          message: `Simulated 503 Service Unavailable from ${channel}`,
          messageFa: `خطای قطعی موقت شبکه شبیه‌سازی‌شده (503) در ${channel}.`,
        });
      }
      if (injected === 'VALIDATION') {
        throw new MarketplaceProviderError({
          provider: channel,
          code: 'VALIDATION_ERROR',
          category: 'VALIDATION',
          httpStatus: 422,
          retryable: false,
          message: `Simulated 422 Validation Error from ${channel}`,
          messageFa: `خطای اعتبارسنجی شبیه‌سازی‌شده (422) از سوی ${channel}: فیلدهای ارسالی رد شدند.`,
        });
      }
    }

    if (process.env.NODE_ENV === 'test' || channel === 'MANUAL') return;

    if (this.config.rateLimitEnabled) {
      const now = Date.now();
      const current = this.requestCounts.get(channel) || { count: 0, resetAt: now + 5000 };
      if (now > current.resetAt) {
        current.count = 1;
        current.resetAt = now + 5000;
      } else {
        current.count++;
      }
      this.requestCounts.set(channel, current);

      if (current.count > 25) {
        throw new MarketplaceProviderError({
          provider: channel,
          code: 'RATE_LIMITED',
          category: 'RATE_LIMIT',
          httpStatus: 429,
          retryable: true,
          message: `Rate limit exceeded on ${channel}`,
          messageFa: `سرویس ${channel} به دلیل درخواست‌های متعدد خطای ۴۲۹ (Too Many Requests) صادر کرد.`,
        });
      }
    }

    if (this.config.chaosLevel > 0 && Math.random() < this.config.chaosLevel) {
      const isTimeout = Math.random() < 0.5;
      throw new MarketplaceProviderError({
        provider: channel,
        code: isTimeout ? 'GATEWAY_TIMEOUT' : 'SERVICE_UNAVAILABLE',
        category: 'NETWORK',
        httpStatus: isTimeout ? 504 : 503,
        retryable: true,
        message: isTimeout ? `Gateway Timeout 504 on ${channel}` : `Service Unavailable 503 on ${channel}`,
        messageFa: isTimeout
          ? `مهلت اتصال به سرور شبیه‌ساز ${channel} به پایان رسید (Gateway Timeout 504).`
          : `سرویس سرور ${channel} موقتاً در دسترس نیست (Service Unavailable 503).`,
      });
    }
  }

  public saveListing(item: MockListingItem): void {
    this.listings.set(item.channelListingId, item);
  }

  public deleteListing(channelListingId: string): boolean {
    return this.listings.delete(channelListingId);
  }

  public getListing(channelListingId: string): MockListingItem | undefined {
    const item = this.listings.get(channelListingId);
    if (!item) return undefined;

    if (item.channel === 'DIGIKALA' && item.status === 'PENDING_REVIEW' && item.reviewDelayMs) {
      const elapsed = Date.now() - item.submittedAt.getTime();
      if (elapsed >= item.reviewDelayMs) {
        if (this.config.forceReject) {
          item.status = 'REJECTED';
          item.rejectionReason = 'رد توسط کارشناس ناظر دیجی‌کالا: محتوای تصویر یا عنوان با استانداردها مطابقت ندارد.';
        } else {
          item.status = 'LIVE';
        }
        item.reviewedAt = new Date();
      }
    }

    return item;
  }

  public forceApproveAllPending(): number {
    let count = 0;
    for (const item of this.listings.values()) {
      if (item.status === 'PENDING_REVIEW') {
        item.status = 'LIVE';
        item.reviewedAt = new Date();
        delete item.rejectionReason;
        count++;
      }
    }
    return count;
  }

  public forceRejectAllPending(): number {
    let count = 0;
    for (const item of this.listings.values()) {
      if (item.status === 'PENDING_REVIEW') {
        item.status = 'REJECTED';
        item.rejectionReason = 'رد آزمایشی از طریق پنل کنترل شبیه‌ساز توسط کاربر.';
        item.reviewedAt = new Date();
        count++;
      }
    }
    return count;
  }

  public getAllListingsByChannel(channel?: ChannelType): MockListingItem[] {
    const all = Array.from(this.listings.values()).map(
      (item) => this.getListing(item.channelListingId)!
    );
    if (channel) return all.filter((l) => l.channel === channel);
    return all.sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());
  }

  public clear(): void {
    this.listings.clear();
    this.config.simulatedFailures = {};
  }
}

export const mockMarketplaceStore = new MockMarketplaceStore();
