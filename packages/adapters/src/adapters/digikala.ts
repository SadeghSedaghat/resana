import crypto from 'crypto';
import {
  ChannelAdapter,
  AuthResult,
  ConnectionStatusResult,
  ProductPayload,
  ListingResult,
  ImageInput,
  ValidationResult,
  ValidationRuleViolation,
  NormalizedMarketplaceProduct,
  NormalizedMarketplaceOrder,
  SyncBatchResult,
} from '../types';
import { ChannelType, ListingStatusEnum, tomanToRial, FORBIDDEN_WORDS } from '@resana/shared';
import { mockMarketplaceStore } from '../mock/store';
import { normalizeProviderError } from '../errors';

export class DigikalaMockProvider implements ChannelAdapter {
  public readonly channel: ChannelType = 'DIGIKALA';
  public readonly isSimulated: boolean = true;

  constructor(private readonly mode: 'mock' | 'real' = 'mock') {}

  async connect(account: Record<string, unknown>): Promise<AuthResult> {
    return this.authenticate(account);
  }

  async disconnect(): Promise<{ success: boolean }> {
    mockMarketplaceStore.setConnected(this.channel, false);
    return { success: true };
  }

  async getConnectionStatus(): Promise<ConnectionStatusResult> {
    return {
      provider: this.channel,
      connected: mockMarketplaceStore.isConnected(this.channel),
      isSimulated: this.isSimulated,
      status: mockMarketplaceStore.isConnected(this.channel) ? 'CONNECTED' : 'DISCONNECTED',
      lastCheckedAt: new Date(),
      details: 'Demo / Mock Integration (دیجی‌کالا شبیه‌سازی‌شده)',
    };
  }

  async authenticate(_account: Record<string, unknown>): Promise<AuthResult> {
    if (this.mode === 'real') {
      throw new Error('اتصال به دیجی‌کالا در حالت واقعی هنوز پیاده‌سازی نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    mockMarketplaceStore.setConnected(this.channel, true);

    return {
      success: true,
      token: `mock-dk-token-${crypto.randomBytes(8).toString('hex')}`,
      expiresIn: 86400,
    };
  }

  async refreshToken(_account: Record<string, unknown>): Promise<void> {
    await mockMarketplaceStore.simulateLatency();
  }

  validate(product: ProductPayload): ValidationResult {
    const errors: ValidationRuleViolation[] = [];

    if (!product.title || product.title.trim().length === 0) {
      errors.push({ field: 'title', messageFa: 'عنوان محصول برای دیجی‌کالا الزامی است.' });
    } else if (product.title.length > 100) {
      errors.push({
        field: 'title',
        messageFa: `عنوان محصول برای دیجی‌کالا بیش از ۱۰۰ کاراکتر است (تعداد فعلی: ${product.title.length}).`,
      });
    }

    if (!product.images || product.images.length < 3) {
      errors.push({
        field: 'images',
        messageFa: `حداقل ۳ تصویر باکیفیت برای انتشار در دیجی‌کالا الزامی است (تعداد فعلی: ${product.images?.length || 0}).`,
      });
    }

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

    return { valid: errors.length === 0, errors };
  }

  async fetchProducts(): Promise<NormalizedMarketplaceProduct[]> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    return mockMarketplaceStore.getAllListingsByChannel(this.channel).map((item) => ({
      externalId: item.channelListingId,
      sku: item.sku || item.channelListingId,
      title: item.title,
      description: item.description,
      priceToman: Math.floor(item.channelPrice / 10),
      channelPrice: item.channelPrice,
      currency: 'RIAL',
      inventoryQuantity: item.inventoryQuantity ?? 10,
      status: item.status,
      images: item.images,
      updatedAt: item.reviewedAt || item.submittedAt,
    }));
  }

  async createProduct(product: ProductPayload): Promise<ListingResult> {
    return this.createListing(product);
  }

  async updateProduct(externalId: string, changes: Partial<ProductPayload>): Promise<ListingResult> {
    return this.updateListing(externalId, changes);
  }

  async deleteProduct(externalId: string) {
    await mockMarketplaceStore.simulateLatency();
    try {
      mockMarketplaceStore.checkChaos(this.channel);
      mockMarketplaceStore.deleteListing(externalId);
      return { success: true };
    } catch (err) {
      return { success: false, error: normalizeProviderError(err, this.channel) };
    }
  }

  async fetchOrders(): Promise<NormalizedMarketplaceOrder[]> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    return [
      {
        externalOrderId: `DK-ORD-${Math.floor(10000 + Math.random() * 89999)}`,
        sourceProvider: 'DIGIKALA',
        customerName: 'نیما رحیمی (دمو دیجی‌کالا)',
        customerPhone: '09129998877',
        customerCity: 'تهران',
        shippingAddress: 'تهران، یوسف‌آباد، خیابان اسدآبادی، پلاک ۶۷',
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        totalAmount: 4_250_000,
        orderedAt: new Date(),
        items: [{ sku: 'RSN-AUD-ANC', title: 'هدفون بی‌سیم دور گوشی نویز کنسلینگ فعال ANC', quantity: 1, unitPrice: 4_250_000 }],
      },
    ];
  }

  async updateInventory(externalId: string, quantity: number): Promise<ListingResult> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    const existing = mockMarketplaceStore.getListing(externalId);
    if (existing) {
      existing.inventoryQuantity = quantity;
      mockMarketplaceStore.saveListing(existing);
    }
    return {
      success: true,
      channelListingId: externalId,
      status: existing?.status || 'LIVE',
      currency: 'RIAL',
    };
  }

  async synchronize(products: ProductPayload[] = []): Promise<SyncBatchResult> {
    const errors = [];
    let syncedProducts = 0;
    for (const p of products) {
      try {
        const res = await this.createProduct(p);
        if (res.success) syncedProducts++;
        else if (res.structuredError) errors.push(res.structuredError);
      } catch (err) {
        errors.push(normalizeProviderError(err, this.channel));
      }
    }
    const orders = await this.fetchOrders().catch(() => []);
    return {
      provider: this.channel,
      syncedProducts,
      fetchedOrders: orders.length,
      errors,
      completedAt: new Date(),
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
      throw new Error('اتصال واقعی به دیجی‌کالا فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const channelListingId = `DK-${Math.floor(1000000 + Math.random() * 9000000)}`;
    const rialPrice = tomanToRial(product.basePrice);
    const reviewDelayMs = Math.floor(Math.random() * (15000 - 5000 + 1)) + 5000;

    mockMarketplaceStore.saveListing({
      channelListingId,
      channel: this.channel,
      sku: product.sku,
      title: product.title,
      description: product.description,
      channelPrice: rialPrice,
      currency: 'RIAL',
      inventoryQuantity: product.inventoryQuantity ?? 10,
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

export class DigikalaAdapter extends DigikalaMockProvider {}
