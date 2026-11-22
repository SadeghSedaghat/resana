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
  tomanToBasalam,
} from '@resana/shared';
import { mockMarketplaceStore } from '../mock/store';

export class BasalamAdapter implements ChannelAdapter {
  public readonly channel: ChannelType = 'BASALAM';
  public readonly isSimulated: boolean = true;

  constructor(private readonly mode: 'mock' | 'real' = 'mock') {}

  async authenticate(account: Record<string, unknown>): Promise<AuthResult> {
    if (this.mode === 'real') {
      // TODO: Connect to Basalam Vendor API (https://vendor.basalam.com/api/v1/auth)
      throw new Error('اتصال واقعی به باسلام هنوز فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    return {
      success: true,
      token: `mock-bs-token-${crypto.randomBytes(8).toString('hex')}`,
      expiresIn: 86400 * 30,
    };
  }

  async refreshToken(account: Record<string, unknown>): Promise<void> {
    await mockMarketplaceStore.simulateLatency();
  }

  validate(product: ProductPayload): ValidationResult {
    const errors: ValidationRuleViolation[] = [];

    // Title constraint: max 120 chars
    if (!product.title || product.title.trim().length === 0) {
      errors.push({ field: 'title', messageFa: 'عنوان محصول برای باسلام الزامی است.' });
    } else if (product.title.length > 120) {
      errors.push({
        field: 'title',
        messageFa: `عنوان محصول برای باسلام بیش از ۱۲۰ کاراکتر است (تعداد فعلی: ${product.title.length}).`,
      });
    }

    // Images: up to 10 images (min 1)
    if (!product.images || product.images.length === 0) {
      errors.push({ field: 'images', messageFa: 'حداقل ۱ تصویر برای غرفه باسلام الزامی است.' });
    } else if (product.images.length > 10) {
      errors.push({
        field: 'images',
        messageFa: `حداکثر ۱۰ تصویر برای باسلام مجاز است (ارسال شده: ${product.images.length}).`,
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
        errorMessage: 'محصول با ضوابط باسلام همخوانی ندارد.',
      };
    }

    if (this.mode === 'real') {
      // TODO: Call official Basalam Vendor API POST /products
      throw new Error('اتصال واقعی به باسلام فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const channelListingId = `BS-${Math.floor(100000 + Math.random() * 900000)}`;
    const tomanPrice = tomanToBasalam(product.basePrice);

    mockMarketplaceStore.saveListing({
      channelListingId,
      channel: this.channel,
      title: product.title,
      description: product.description,
      channelPrice: tomanPrice,
      currency: 'TOMAN',
      images: product.images.map((img) => img.url),
      status: 'LIVE', // Basalam approval is instant
      submittedAt: new Date(),
      reviewedAt: new Date(),
    });

    return {
      success: true,
      channelListingId,
      status: 'LIVE',
      channelPrice: tomanPrice,
      currency: 'TOMAN',
      rawResponse: {
        message: 'محصول فوراً در غرفه باسلام فعال شد.',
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
        errorMessage: 'محصول با این شناسه در باسلام یافت نشد.',
      };
    }

    if (changes.title) existing.title = changes.title;
    if (changes.description) existing.description = changes.description;
    if (changes.basePrice) existing.channelPrice = tomanToBasalam(changes.basePrice);
    if (changes.images) existing.images = changes.images.map((img) => img.url);

    mockMarketplaceStore.saveListing(existing);

    return {
      success: true,
      channelListingId,
      status: 'LIVE',
      channelPrice: existing.channelPrice,
      currency: 'TOMAN',
    };
  }

  async updatePrice(channelListingId: string, priceToman: number): Promise<ListingResult> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const existing = mockMarketplaceStore.getListing(channelListingId);
    const price = tomanToBasalam(priceToman);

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
