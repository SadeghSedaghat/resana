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
import { ChannelType, ListingStatusEnum, tomanToDivar } from '@resana/shared';
import { mockMarketplaceStore } from '../mock/store';
import { normalizeProviderError } from '../errors';

export class DivarMockProvider implements ChannelAdapter {
  public readonly channel: ChannelType = 'DIVAR';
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
      details: 'Demo / Mock Integration (دیوار شبیه‌سازی‌شده)',
    };
  }

  async authenticate(_account: Record<string, unknown>): Promise<AuthResult> {
    if (this.mode === 'real') {
      throw new Error('اتصال واقعی به پلتفرم دیوار هنوز فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    mockMarketplaceStore.setConnected(this.channel, true);

    return {
      success: true,
      token: `mock-divar-token-${crypto.randomBytes(8).toString('hex')}`,
      expiresIn: 86400 * 30,
    };
  }

  async refreshToken(_account: Record<string, unknown>): Promise<void> {
    await mockMarketplaceStore.simulateLatency();
  }

  validate(product: ProductPayload): ValidationResult {
    const errors: ValidationRuleViolation[] = [];

    if (!product.title || product.title.trim().length === 0) {
      errors.push({ field: 'title', messageFa: 'عنوان آگهی برای دیوار الزامی است.' });
    } else if (product.title.length > 70) {
      errors.push({
        field: 'title',
        messageFa: `عنوان محصول برای دیوار بیش از ۷۰ کاراکتر است (تعداد فعلی: ${product.title.length}).`,
      });
    }

    if (!product.images || product.images.length === 0) {
      errors.push({ field: 'images', messageFa: 'حداقل ۱ عکس برای ثبت آگهی در دیوار الزامی است.' });
    } else if (product.images.length > 5) {
      errors.push({
        field: 'images',
        messageFa: `حداکثر ۵ تصویر برای آگهی دیوار مجاز است (تعداد فعلی: ${product.images.length}).`,
      });
    }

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
      priceToman: item.channelPrice,
      channelPrice: item.channelPrice,
      currency: 'TOMAN',
      inventoryQuantity: item.inventoryQuantity ?? 1,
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
        externalOrderId: `DIV-ORD-${Math.floor(10000 + Math.random() * 89999)}`,
        sourceProvider: 'DIVAR',
        customerName: 'پویا شریفی (دمو دیوار)',
        customerPhone: '09361112233',
        customerCity: 'تهران',
        shippingAddress: 'تهران، سعادت‌آباد، میدان کاج، پلاک ۳۲',
        status: 'PENDING',
        paymentStatus: 'UNPAID',
        totalAmount: 2_950_000,
        orderedAt: new Date(),
        items: [{ sku: 'RSN-WTC-AMO', title: 'ساعت هوشمند مچی ضدآب با نمایشگر AMOLED و حسگر ضربان', quantity: 1, unitPrice: 2_950_000 }],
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
      status: quantity > 0 ? 'LIVE' : 'DRAFT',
      currency: 'TOMAN',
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
        errorMessage: 'محصول با شرایط ثبت آگهی در دیوار مطابقت ندارد.',
      };
    }

    if (this.mode === 'real') {
      throw new Error('اتصال واقعی به دیوار هنوز فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const channelListingId = `DIV-${Math.floor(10000 + Math.random() * 90000)}`;
    const tomanPrice = tomanToDivar(product.basePrice);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    mockMarketplaceStore.saveListing({
      channelListingId,
      channel: this.channel,
      sku: product.sku,
      title: product.title,
      description: product.description,
      channelPrice: tomanPrice,
      currency: 'TOMAN',
      inventoryQuantity: product.inventoryQuantity ?? 1,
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

export class DivarAdapter extends DivarMockProvider {}
