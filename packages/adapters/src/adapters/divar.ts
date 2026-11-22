import crypto from 'crypto';
import {
  ChannelAdapter,
  AuthResult,
  ProductPayload,
  ListingResult,
  ImageInput,
  ValidationResult,
  ValidationRuleViolation,
} from '../types';
import {
  ChannelType,
  ListingStatusEnum,
  tomanToDivar,
} from '@resana/shared';
import { mockMarketplaceStore } from '../mock/store';

export class DivarAdapter implements ChannelAdapter {
  public readonly channel: ChannelType = 'DIVAR';
  public readonly isSimulated: boolean = true;

  constructor(private readonly mode: 'mock' | 'real' = 'mock') {}

  async authenticate(account: Record<string, unknown>): Promise<AuthResult> {
    if (this.mode === 'real') {
      // TODO: Connect to Divar Open Platform API (https://open.divar.ir/docs)
      throw new Error('اتصال واقعی به پلتفرم دیوار هنوز فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    return {
      success: true,
      token: `mock-divar-token-${crypto.randomBytes(8).toString('hex')}`,
      expiresIn: 86400 * 30,
    };
  }

  async refreshToken(account: Record<string, unknown>): Promise<void> {
    await mockMarketplaceStore.simulateLatency();
  }

  validate(product: ProductPayload): ValidationResult {
    const errors: ValidationRuleViolation[] = [];

    // Title constraint: max 70 chars (listing style)
    if (!product.title || product.title.trim().length === 0) {
      errors.push({ field: 'title', messageFa: 'عنوان آگهی برای دیوار الزامی است.' });
    } else if (product.title.length > 70) {
      errors.push({
        field: 'title',
        messageFa: `عنوان محصول برای دیوار بیش از ۷۰ کاراکتر است (تعداد فعلی: ${product.title.length}).`,
      });
    }

    // Images constraint: max 5 images
    if (!product.images || product.images.length === 0) {
      errors.push({ field: 'images', messageFa: 'حداقل ۱ عکس برای ثبت آگهی در دیوار الزامی است.' });
    } else if (product.images.length > 5) {
      errors.push({
        field: 'images',
        messageFa: `حداکثر ۵ تصویر برای آگهی دیوار مجاز است (تعداد فعلی: ${product.images.length}).`,
      });
    }

    // Price range constraint
    if (product.basePrice < 10_000) {
      errors.push({
        field: 'basePrice',
        messageFa: 'قیمت محصول برای دیوار نمی‌تواند کمتر از ۱۰,۰۰۰ تومان باشد.',
      });
    } else if (product.basePrice > 2_000_000_000) {
      errors.push({
        field: 'basePrice',
        messageFa: 'قیمت محصول برای دیوار نمی‌تواند بیش از ۲ میلیارد تومان باشد.',
      });
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  async createListing(product: ProductPayload): Promise<ListingResult> {
    const validation = this.validate(product);
    if (!validation.valid) {
      return {
        success: false,
        status: 'REJECTED',
        rejectionReason: validation.errors.map((e) => e.messageFa).join(' | '),
        errorMessage: 'محصول با شرایط ثبت آگهی در دیوار مطابقت ندارد.',
      };
    }

    if (this.mode === 'real') {
      // TODO: Call official Divar Open API POST /v1/open-platform/posts
      throw new Error('اتصال واقعی به دیوار هنوز فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const channelListingId = `DIV-${Math.floor(10000 + Math.random() * 90000)}`;
    const tomanPrice = tomanToDivar(product.basePrice);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30-day expiry

    mockMarketplaceStore.saveListing({
      channelListingId,
      channel: this.channel,
      title: product.title,
      description: product.description,
      channelPrice: tomanPrice,
      currency: 'TOMAN',
      images: product.images.map((img) => img.url),
      status: 'LIVE',
      submittedAt: new Date(),
      reviewedAt: new Date(),
      expiresAt,
    });

    return {
      success: true,
      channelListingId,
      status: 'LIVE',
      channelPrice: tomanPrice,
      currency: 'TOMAN',
      expiresAt,
      rawResponse: {
        message: 'آگهی در دیوار منتشر شد (انقضا: ۳۰ روز دیگر).',
        expiresAt: expiresAt.toISOString(),
      },
    };
  }

  async updateListing(channelListingId: string, changes: Partial<ProductPayload>): Promise<ListingResult> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const existing = mockMarketplaceStore.getListing(channelListingId);
    if (!existing) {
      return {
        success: false,
        status: 'FAILED',
        errorMessage: 'آگهی مورد نظر در دیوار یافت نشد.',
      };
    }

    if (changes.title) existing.title = changes.title;
    if (changes.description) existing.description = changes.description;
    if (changes.basePrice) existing.channelPrice = tomanToDivar(changes.basePrice);
    if (changes.images) existing.images = changes.images.map((img) => img.url);

    mockMarketplaceStore.saveListing(existing);

    return {
      success: true,
      channelListingId,
      status: 'LIVE',
      channelPrice: existing.channelPrice,
      currency: 'TOMAN',
      expiresAt: existing.expiresAt,
    };
  }

  async updatePrice(channelListingId: string, priceToman: number): Promise<ListingResult> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const existing = mockMarketplaceStore.getListing(channelListingId);
    const price = tomanToDivar(priceToman);

    if (existing) {
      existing.channelPrice = price;
      mockMarketplaceStore.saveListing(existing);
    }

    return {
      success: true,
      channelListingId,
      status: 'LIVE',
      channelPrice: price,
      currency: 'TOMAN',
    };
  }

  async uploadImages(images: ImageInput[]): Promise<string[]> {
    await mockMarketplaceStore.simulateLatency();
    return images.map((img) => img.url);
  }

  async getListingStatus(channelListingId: string): Promise<ListingStatusEnum> {
    await mockMarketplaceStore.simulateLatency();
    const listing = mockMarketplaceStore.getListing(channelListingId);
    return listing ? listing.status : 'FAILED';
  }
}
