import { ChannelType, ListingStatusEnum } from '@resana/shared';

export interface MockListingItem {
  channelListingId: string;
  channel: ChannelType;
  title: string;
  description: string;
  channelPrice: number; // In channel currency (Rial for Digikala, Toman for Basalam/Divar)
  currency: 'RIAL' | 'TOMAN';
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
}

class MockMarketplaceStore {
  private listings: Map<string, MockListingItem> = new Map();
  private requestCounts: Map<string, { count: number; resetAt: number }> = new Map();

  public config: MockChaosConfig = {
    chaosLevel: 0.15,
    forceReject: false,
    rateLimitEnabled: true,
    minLatencyMs: 200,
    maxLatencyMs: 1500,
  };

  constructor() {
    if (process.env.MOCK_CHAOS_LEVEL) {
      this.config.chaosLevel = parseFloat(process.env.MOCK_CHAOS_LEVEL) || 0.15;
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

  /**
   * Simulate realistic latency (200-1500ms) unless disabled (e.g. during fast tests)
   */
  public async simulateLatency(skip: boolean = false): Promise<void> {
    if (skip || process.env.NODE_ENV === 'test') return;
    const { minLatencyMs, maxLatencyMs } = this.config;
    const delay = Math.floor(Math.random() * (maxLatencyMs - minLatencyMs + 1)) + minLatencyMs;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  /**
   * Simulate transient 503 / timeout chaos and 429 rate limits
   */
  public checkChaos(channel: ChannelType): void {
    if (process.env.NODE_ENV === 'test') return;

    // Rate limit check: max 20 requests per 5 seconds per channel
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
        const error: any = new Error(`سرویس ${channel} به دلیل درخواست‌های متعدد خطای ۴۲۹ (Too Many Requests) صادر کرد.`);
        error.status = 429;
        throw error;
      }
    }

    // Chaos level transient failure (HTTP 503 / Timeout)
    if (this.config.chaosLevel > 0 && Math.random() < this.config.chaosLevel) {
      const isTimeout = Math.random() < 0.5;
      if (isTimeout) {
        const error: any = new Error(`مهلت اتصال به سرور شبیه‌ساز ${channel} به پایان رسید (Gateway Timeout 504).`);
        error.status = 504;
        throw error;
      } else {
        const error: any = new Error(`سرویس سرور ${channel} موقتاً در دسترس نیست (Service Unavailable 503).`);
        error.status = 503;
        throw error;
      }
    }
  }

  public saveListing(item: MockListingItem): void {
    this.listings.set(item.channelListingId, item);
  }

  public getListing(channelListingId: string): MockListingItem | undefined {
    const item = this.listings.get(channelListingId);
    if (!item) return undefined;

    // Digikala asynchronous review transition (PENDING_REVIEW -> LIVE / REJECTED)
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
    const all = Array.from(this.listings.values()).map((item) => {
      // Trigger lazy review update
      return this.getListing(item.channelListingId)!;
    });

    if (channel) {
      return all.filter((l) => l.channel === channel);
    }
    return all.sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());
  }

  public clear(): void {
    this.listings.clear();
  }
}

export const mockMarketplaceStore = new MockMarketplaceStore();
