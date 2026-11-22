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
  tomanToRial,
  FORBIDDEN_WORDS,
} from '@resana/shared';
import { mockMarketplaceStore } from '../mock/store';

export class DigikalaAdapter implements ChannelAdapter {
  public readonly channel: ChannelType = 'DIGIKALA';
  public readonly isSimulated: boolean = true;

  constructor(private readonly mode: 'mock' | 'real' = 'mock') {}

  async authenticate(account: Record<string, unknown>): Promise<AuthResult> {
    if (this.mode === 'real') {
      // TODO: Connect to Digikala Seller Open API (https://seller.digikala.com/api/v1/auth)
      throw new Error('اتصال به دیجی‌کالا در حالت واقعی هنوز پیاده‌سازی نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    return {
      success: true,
      token: `mock-dk-token-${crypto.randomBytes(8).toString('hex')}`,
      expiresIn: 86400,
    };
  }

  async refreshToken(account: Record<string, unknown>): Promise<void> {
    await mockMarketplaceStore.simulateLatency();
  }

  validate(product: ProductPayload): ValidationResult {
    const errors: ValidationRuleViolation[] = [];

    // Title constraint: max 100 chars
    if (!product.title || product.title.trim().length === 0) {
      errors.push({ field: 'title', messageFa: 'عنوان محصول برای دیجی‌کالا الزامی است.' });
    } else if (product.title.length > 100) {
      errors.push({
        field: 'title',
        messageFa: `عنوان محصول برای دیجی‌کالا بیش از ۱۰۰ کاراکتر است (تعداد فعلی: ${product.title.length}).`,
      });
    }

    // Min 3 images constraint
    if (!product.images || product.images.length < 3) {
      errors.push({
        field: 'images',
        messageFa: `حداقل ۳ تصویر باکیفیت برای انتشار در دیجی‌کالا الزامی است (تعداد فعلی: ${product.images?.length || 0}).`,
      });
    }

    // Forbidden words check
    if (product.title || product.description) {
      const fullText = `${product.title} ${product.description}`;
      for (const word of FORBIDDEN_WORDS) {
        if (fullText.includes(word)) {
          errors.push({
            field: 'forbiddenWord',
            messageFa: `استفاده از عبارت غیرمجاز «${word}» در محتوای دیجی‌کالا مجاز نیست.`,
          });
          break;
        }
      }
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
        errorMessage: 'محصول استانداردهای اعتبارسنجی دیجی‌کالا را ندارد.',
      };
    }

    if (this.mode === 'real') {
      // TODO: Call official Digikala Marketplace POST /api/v1/variants
      throw new Error('اتصال واقعی به دیجی‌کالا فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const channelListingId = `DK-${Math.floor(1000000 + Math.random() * 9000000)}`;
    const rialPrice = tomanToRial(product.basePrice);

    // Random review delay: 5 to 15 seconds
    const reviewDelayMs = Math.floor(Math.random() * (15000 - 5000 + 1)) + 5000;

    mockMarketplaceStore.saveListing({
      channelListingId,
      channel: this.channel,
      title: product.title,
      description: product.description,
      channelPrice: rialPrice,
      currency: 'RIAL',
      images: product.images.map((img) => img.url),
      status: 'PENDING_REVIEW',
      submittedAt: new Date(),
      reviewDelayMs,
    });

    return {
      success: true,
      channelListingId,
      status: 'PENDING_REVIEW',
      channelPrice: rialPrice,
      currency: 'RIAL',
      rawResponse: {
        message: 'محصول با موفقیت در دیجی‌کالا ثبت شد و به صف بازبینی ناظران رفت.',
        reviewDelayMs,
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
        errorMessage: 'شناسه کالای دیجی‌کالا یافت نشد.',
      };
    }

    if (changes.title) existing.title = changes.title;
    if (changes.description) existing.description = changes.description;
    if (changes.basePrice) existing.channelPrice = tomanToRial(changes.basePrice);
    if (changes.images) existing.images = changes.images.map((img) => img.url);

    // Re-verify if content was modified
    existing.status = 'PENDING_REVIEW';
    existing.submittedAt = new Date();
    existing.reviewDelayMs = 5000;
    mockMarketplaceStore.saveListing(existing);

    return {
      success: true,
      channelListingId,
      status: 'PENDING_REVIEW',
      channelPrice: existing.channelPrice,
      currency: 'RIAL',
    };
  }

  async updatePrice(channelListingId: string, priceToman: number): Promise<ListingResult> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const existing = mockMarketplaceStore.getListing(channelListingId);
    const rialPrice = tomanToRial(priceToman);

    if (existing) {
      existing.channelPrice = rialPrice;
      mockMarketplaceStore.saveListing(existing);
    }

    return {
      success: true,
      channelListingId,
      status: existing?.status || 'LIVE',
      channelPrice: rialPrice,
      currency: 'RIAL',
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
