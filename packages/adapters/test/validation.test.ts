import { describe, it, expect, beforeEach } from 'vitest';
import {
  DigikalaAdapter,
  BasalamAdapter,
  DivarAdapter,
  mockMarketplaceStore,
} from '../src';

describe('Marketplace Validation & Adapter Rules', () => {
  beforeEach(() => {
    mockMarketplaceStore.clear();
    mockMarketplaceStore.setChaosLevel(0); // Disable chaos for deterministic unit tests
  });

  describe('DigikalaAdapter', () => {
    const adapter = new DigikalaAdapter('mock');

    it('rejects title longer than 100 characters', () => {
      const longTitle = 'الف'.repeat(101);
      const res = adapter.validate({
        title: longTitle,
        description: 'توضیحات تست استاندارد محصول',
        basePrice: 100000,
        categoryId: 'cat-digital',
        images: [
          { key: '1.jpg', url: 'https://example.com/1.jpg' },
          { key: '2.jpg', url: 'https://example.com/2.jpg' },
          { key: '3.jpg', url: 'https://example.com/3.jpg' },
        ],
      });

      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.field === 'title')).toBe(true);
      expect(res.errors[0].messageFa).toContain('بیش از ۱۰۰ کاراکتر');
    });

    it('rejects product with fewer than 3 images', () => {
      const res = adapter.validate({
        title: 'گوشی موبایل تست',
        description: 'توضیحات تست استاندارد',
        basePrice: 5000000,
        categoryId: 'cat-digital',
        images: [{ key: '1.jpg', url: 'https://example.com/1.jpg' }],
      });

      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.field === 'images')).toBe(true);
      expect(res.errors[0].messageFa).toContain('حداقل ۳ تصویر');
    });

    it('rejects forbidden words like «فیک» or «گارانتی غیررسمی»', () => {
      const res = adapter.validate({
        title: 'ایرپاد فیک طرح اپل با کیفیت بالا',
        description: 'توضیحات محصول همراه با گارانتی غیررسمی شرکتی',
        basePrice: 800000,
        categoryId: 'cat-digital',
        images: [
          { key: '1.jpg', url: 'https://example.com/1.jpg' },
          { key: '2.jpg', url: 'https://example.com/2.jpg' },
          { key: '3.jpg', url: 'https://example.com/3.jpg' },
        ],
      });

      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.field === 'forbiddenWord')).toBe(true);
      expect(res.errors.some((e) => e.messageFa.includes('غیرمجاز'))).toBe(true);
    });

    it('converts Toman to Rial on createListing and returns PENDING_REVIEW', async () => {
      const res = await adapter.createListing({
        title: 'هدفون گیمینگ حرفه‌ای سیمی',
        description: 'هدفون گیمینگ با صدای فراگیر استریو و میکروفون باکیفیت',
        basePrice: 1_250_000, // 1,250,000 Toman = 12,500,000 Rial
        categoryId: 'cat-digital',
        images: [
          { key: '1.jpg', url: 'https://example.com/1.jpg' },
          { key: '2.jpg', url: 'https://example.com/2.jpg' },
          { key: '3.jpg', url: 'https://example.com/3.jpg' },
        ],
      });

      expect(res.success).toBe(true);
      expect(res.status).toBe('PENDING_REVIEW');
      expect(res.channelPrice).toBe(12_500_000);
      expect(res.currency).toBe('RIAL');
      expect(res.channelListingId).toMatch(/^DK-\d+/);
    });
  });

  describe('BasalamAdapter', () => {
    const adapter = new BasalamAdapter('mock');

    it('rejects title longer than 120 characters', () => {
      const longTitle = 'ب'.repeat(121);
      const res = adapter.validate({
        title: longTitle,
        description: 'توضیحات باسلام',
        basePrice: 50000,
        categoryId: 'cat-home',
        images: [{ key: '1.jpg', url: 'https://example.com/1.jpg' }],
      });

      expect(res.valid).toBe(false);
      expect(res.errors[0].messageFa).toContain('بیش از ۱۲۰ کاراکتر');
    });

    it('approves listing instantly with status LIVE and price in Toman', async () => {
      const res = await adapter.createListing({
        title: 'عسل طبیعی کوهستان سبلان ۱ کیلوگرمی',
        description: 'عسل طبیعی بدون شکر و خالص برداشت از کندوهای سبلان',
        basePrice: 350_000,
        categoryId: 'cat-supermarket',
        images: [{ key: '1.jpg', url: 'https://example.com/1.jpg' }],
      });

      expect(res.success).toBe(true);
      expect(res.status).toBe('LIVE');
      expect(res.channelPrice).toBe(350_000);
      expect(res.currency).toBe('TOMAN');
      expect(res.channelListingId).toMatch(/^BS-\d+/);
    });
  });

  describe('DivarAdapter', () => {
    const adapter = new DivarAdapter('mock');

    it('rejects title longer than 70 characters', () => {
      const longTitle = 'د'.repeat(71);
      const res = adapter.validate({
        title: longTitle,
        description: 'توضیحات دیوار',
        basePrice: 500000,
        categoryId: 'cat-tools',
        images: [{ key: '1.jpg', url: 'https://example.com/1.jpg' }],
      });

      expect(res.valid).toBe(false);
      expect(res.errors[0].messageFa).toContain('بیش از ۷۰ کاراکتر');
    });

    it('rejects price below 10,000 Toman', () => {
      const res = adapter.validate({
        title: 'پیچ‌گوشتی ۴ سو',
        description: 'ابزار دستی خانگی مناسب کارهای سبک',
        basePrice: 5000, // Less than 10,000
        categoryId: 'cat-tools',
        images: [{ key: '1.jpg', url: 'https://example.com/1.jpg' }],
      });

      expect(res.valid).toBe(false);
      expect(res.errors[0].messageFa).toContain('کمتر از ۱۰,۰۰۰ تومان');
    });

    it('sets 30-day expiry date and LIVE status', async () => {
      const res = await adapter.createListing({
        title: 'دریل چکشی برقی ۱۳ میلی‌متری رونیکس',
        description: 'دریل چکشی نو آکبند همراه با کیفBMC و مته‌های اصلی',
        basePrice: 2_400_000,
        categoryId: 'cat-tools',
        images: [{ key: '1.jpg', url: 'https://example.com/1.jpg' }],
      });

      expect(res.success).toBe(true);
      expect(res.status).toBe('LIVE');
      expect(res.expiresAt).toBeDefined();

      const diffDays = Math.round(
        (res.expiresAt!.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      expect(diffDays).toBe(30);
    });
  });
});
