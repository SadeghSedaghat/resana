import {
  ChannelAdapter,
  AuthResult,
  ConnectionStatusResult,
  ProductPayload,
  ListingResult,
  ImageInput,
  ValidationResult,
  NormalizedMarketplaceProduct,
  NormalizedMarketplaceOrder,
  SyncBatchResult,
} from '../types';
import { ChannelType, ListingStatusEnum } from '@resana/shared';
import { mockMarketplaceStore } from '../mock/store';

export class ManualProvider implements ChannelAdapter {
  public readonly channel: ChannelType = 'MANUAL';
  public readonly isSimulated: boolean = false;

  async connect(_account: Record<string, unknown>): Promise<AuthResult> {
    mockMarketplaceStore.setConnected(this.channel, true);
    return { success: true, token: 'manual-local-store', expiresIn: 86400 * 365 };
  }

  async disconnect(): Promise<{ success: boolean }> {
    mockMarketplaceStore.setConnected(this.channel, false);
    return { success: true };
  }

  async getConnectionStatus(): Promise<ConnectionStatusResult> {
    return {
      provider: this.channel,
      connected: mockMarketplaceStore.isConnected(this.channel),
      isSimulated: false,
      status: mockMarketplaceStore.isConnected(this.channel) ? 'CONNECTED' : 'DISCONNECTED',
      lastCheckedAt: new Date(),
      details: 'کاتالوگ محلی بدون وابستگی خارجی',
    };
  }

  async authenticate(account: Record<string, unknown>): Promise<AuthResult> {
    return this.connect(account);
  }

  async refreshToken(): Promise<void> {}

  validate(product: ProductPayload): ValidationResult {
    const errors = [];
    if (!product.title || product.title.trim().length < 2) {
      errors.push({ field: 'title', messageFa: 'عنوان محصول الزامی است.' });
    }
    if (product.basePrice <= 0) {
      errors.push({ field: 'basePrice', messageFa: 'قیمت باید بزرگتر از صفر باشد.' });
    }
    return { valid: errors.length === 0, errors };
  }

  async fetchProducts(): Promise<NormalizedMarketplaceProduct[]> {
    return mockMarketplaceStore.getAllListingsByChannel(this.channel).map((item) => ({
      externalId: item.channelListingId,
      sku: item.sku || item.channelListingId,
      title: item.title,
      description: item.description,
      priceToman: item.channelPrice,
      channelPrice: item.channelPrice,
      currency: 'TOMAN',
      inventoryQuantity: item.inventoryQuantity ?? 10,
      status: item.status,
      images: item.images,
      updatedAt: item.submittedAt,
    }));
  }

  async createProduct(product: ProductPayload): Promise<ListingResult> {
    return this.createListing(product);
  }

  async updateProduct(externalId: string, changes: Partial<ProductPayload>): Promise<ListingResult> {
    return this.updateListing(externalId, changes);
  }

  async deleteProduct(externalId: string) {
    mockMarketplaceStore.deleteListing(externalId);
    return { success: true };
  }

  async fetchOrders(): Promise<NormalizedMarketplaceOrder[]> {
    return [];
  }

  async updateInventory(externalId: string, quantity: number): Promise<ListingResult> {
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
    let syncedProducts = 0;
    for (const p of products) {
      const res = await this.createProduct(p);
      if (res.success) syncedProducts++;
    }
    return {
      provider: this.channel,
      syncedProducts,
      fetchedOrders: 0,
      errors: [],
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
      };
    }

    const channelListingId = `MAN-${Math.floor(100000 + Math.random() * 900000)}`;
    mockMarketplaceStore.saveListing({
      channelListingId,
      channel: this.channel,
      sku: product.sku,
      title: product.title,
      description: product.description,
      channelPrice: Math.round(product.basePrice),
      currency: 'TOMAN',
      inventoryQuantity: product.inventoryQuantity ?? 10,
      images: product.images.map((i) => i.url),
      status: 'LIVE',
      submittedAt: new Date(),
      reviewedAt: new Date(),
    });

    return {
      success: true,
      channelListingId,
      status: 'LIVE',
      channelPrice: Math.round(product.basePrice),
      currency: 'TOMAN',
    };
  }

  async updateListing(channelListingId: string, changes: Partial<ProductPayload>): Promise<ListingResult> {
    const existing = mockMarketplaceStore.getListing(channelListingId);
    if (!existing) {
      return { success: false, status: 'FAILED', errorMessage: 'آیتم یافت نشد.' };
    }
    if (changes.title) existing.title = changes.title;
    if (changes.description) existing.description = changes.description;
    if (changes.basePrice) existing.channelPrice = Math.round(changes.basePrice);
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
    return this.updateListing(channelListingId, { basePrice: priceToman });
  }

  async uploadImages(images: ImageInput[]): Promise<string[]> {
    return images.map((i) => i.url);
  }

  async getListingStatus(channelListingId: string): Promise<ListingStatusEnum> {
    return mockMarketplaceStore.getListing(channelListingId)?.status || 'LIVE';
  }
}
