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
import { ChannelType, ListingStatusEnum, tomanToBasalam } from '@resana/shared';
import { mockMarketplaceStore } from '../mock/store';
import { basalamMockServer } from '../mock/basalam-server';
import { normalizeProviderError } from '../errors';

export class BasalamMockProvider implements ChannelAdapter {
  public readonly channel: ChannelType = 'BASALAM';
  public readonly isSimulated: boolean = true;

  constructor(private readonly mode: 'mock' | 'real' = 'mock') {}

  async connect(account: Record<string, unknown>): Promise<AuthResult> {
    return this.authenticate(account);
  }

  async disconnect(account?: Record<string, unknown>): Promise<{ success: boolean }> {
    const orgId = String(account?.organizationId || '');
    if (orgId) {
      basalamMockServer.revokeOrgSession(orgId);
    }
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
      details: 'SalamAPI v1/v4 Local Simulation (developers.basalam.com)',
    };
  }

  async authenticate(account: Record<string, unknown>): Promise<AuthResult> {
    if (this.mode === 'real') {
      throw new Error('اتصال واقعی به باسلام هنوز فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    mockMarketplaceStore.setConnected(this.channel, true);

    const orgId = String(account?.organizationId || 'seller-demo-uuid-1');
    const tokenRes = basalamMockServer.provisionDirectOAuthForOrg({
      organizationId: orgId,
      organizationName: String(account?.organizationName || 'فروشگاه رسانا'),
      userName: String(account?.userName || 'مدیر فروشگاه'),
      userEmail: String(account?.userEmail || 'demo@rasana.local'),
    });

    return {
      success: true,
      token: tokenRes.access_token,
      refreshToken: tokenRes.refresh_token,
      expiresIn: tokenRes.expires_in,
    };
  }

  async refreshToken(account: Record<string, unknown>): Promise<void> {
    await mockMarketplaceStore.simulateLatency();
    const orgId = String(account?.organizationId || '');
    const active = orgId ? basalamMockServer.getActiveTokenForOrg(orgId) : null;
    if (active) {
      basalamMockServer.exchangeToken({
        grant_type: 'refresh_token',
        client_id: active.clientId,
        client_secret: 'bs_sec_rasana_demo_2025',
        refresh_token: active.refreshToken,
      });
    }
  }

  validate(product: ProductPayload): ValidationResult {
    const errors: ValidationRuleViolation[] = [];

    if (!product.title || product.title.trim().length < 5) {
      errors.push({
        field: 'title',
        messageFa: 'عنوان محصول در باسلام باید حداقل ۵ کاراکتر و واضح باشد.',
      });
    }

    if (product.title && product.title.length > 120) {
      errors.push({
        field: 'title',
        messageFa: 'عنوان محصول در باسلام نباید بیش از ۱۲۰ کاراکتر باشد.',
      });
    }

    if (!product.images || product.images.length < 1) {
      errors.push({
        field: 'images',
        messageFa: 'حداقل ۱ تصویر واضح از کالا برای غرفه باسلام الزامی است.',
      });
    }

    if (!product.basePrice || product.basePrice < 1000) {
      errors.push({
        field: 'basePrice',
        messageFa: 'قیمت محصول در باسلام (بر حسب تومان) باید حداقل ۱٬۰۰۰ تومان باشد.',
      });
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  async fetchProducts(): Promise<NormalizedMarketplaceProduct[]> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    return mockMarketplaceStore
      .getAllListingsByChannel(this.channel)
      .map((l) => ({
        externalId: l.channelListingId,
        sku: l.sku || l.channelListingId,
        title: l.title,
        description: l.description,
        priceToman: l.channelPrice,
        channelPrice: l.channelPrice,
        currency: 'TOMAN' as const,
        inventoryQuantity: l.inventoryQuantity ?? 10,
        images: l.images,
        status: l.status,
        updatedAt: l.submittedAt,
      }));
  }

  async fetchOrders(): Promise<NormalizedMarketplaceOrder[]> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    return [
      {
        externalOrderId: `BS-ORD-${Math.floor(10000 + Math.random() * 89999)}`,
        sourceProvider: 'BASALAM',
        customerName: 'مشتری نمونه باسلام',
        customerPhone: '09123456789',
        customerCity: 'تهران',
        shippingAddress: 'تهران، خیابان انقلاب، پلاک ۱۰',
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        totalAmount: 480_000,
        orderedAt: new Date(),
        items: [
          {
            sku: 'BS-SAMPLE-1',
            title: 'محصول نمونه غرفه باسلام',
            quantity: 1,
            unitPrice: 480_000,
          },
        ],
      },
    ];
  }

  async deleteProduct(externalId: string) {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);
    mockMarketplaceStore.deleteListing(externalId);
    return { success: true };
  }

  async createProduct(product: ProductPayload): Promise<ListingResult> {
    return this.createListing(product);
  }

  async updateProduct(externalId: string, product: Partial<ProductPayload>): Promise<ListingResult> {
    return this.updateListing(externalId, product);
  }

  async updateInventory(externalId: string, quantity: number): Promise<ListingResult> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const existing = mockMarketplaceStore.getListing(externalId);
    if (existing) {
      existing.inventoryQuantity = quantity;
      mockMarketplaceStore.saveListing(existing);
    }

    const numericId = Number(externalId.replace(/^BS-/i, ''));
    if (Number.isFinite(numericId)) {
      const bp = basalamMockServer.getProductById(numericId);
      if (bp) bp.stock = quantity;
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

  // Executes exact 2-step SalamAPI upload:
  // Step 1: POST /v1/files (file_type=product.photo) -> numeric photo IDs
  // Step 2: POST /v1/vendors/{vendor_id}/products -> SalamAPI product record
  async createListing(product: ProductPayload & { sellerId?: string; organizationId?: string }): Promise<ListingResult> {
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
      throw new Error('اتصال واقعی به باسلام فعال نشده است.');
    }

    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const orgId = product.organizationId || product.sellerId || 'seller-demo-uuid-1';
    let tokenRec = basalamMockServer.getActiveTokenForOrg(orgId);
    if (!tokenRec) {
      // Auto-provision fallback for isolated unit tests that instantiate BasalamAdapter directly
      const tok = basalamMockServer.provisionDirectOAuthForOrg({ organizationId: orgId });
      tokenRec = basalamMockServer.verifyBearerToken(tok.access_token);
    }

    const uploadedFileIds: number[] = [];
    for (let idx = 0; idx < product.images.length; idx++) {
      const img = product.images[idx];
      const fileRes = basalamMockServer.uploadFile(tokenRec.accessToken, {
        fileName: `${product.sku || 'product'}-${idx + 1}.jpg`,
        path: img.url,
        fileType: 'product.photo',
      });
      uploadedFileIds.push(Number(fileRes.id));
    }

    const tomanPrice = tomanToBasalam(product.basePrice);
    const createdProduct = basalamMockServer.createVendorProduct(tokenRec.accessToken, tokenRec.vendorId, {
      name: product.title,
      photo: uploadedFileIds[0],
      photos: uploadedFileIds,
      brief: product.description.slice(0, 140),
      description: product.description,
      preparation_days: 2,
      weight: 500,
      package_weight: 600,
      primary_price: tomanPrice,
      stock: product.inventoryQuantity ?? 10,
      sku: product.sku,
      category_id: product.categoryId,
    });

    const channelListingId = `BS-${createdProduct.id}`;

    mockMarketplaceStore.saveListing({
      channelListingId,
      channel: this.channel,
      sku: product.sku,
      title: product.title,
      description: product.description,
      channelPrice: tomanPrice,
      currency: 'TOMAN',
      inventoryQuantity: product.inventoryQuantity ?? 10,
      images: product.images.map((img) => img.url),
      status: 'LIVE',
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
        salamApiProductId: createdProduct.id,
        vendorId: createdProduct.vendor_id,
        uploadedPhotoIds: uploadedFileIds,
        message: 'محصول طی دو مرحله (/v1/files و /v1/vendors/{id}/products) در غرفه باسلام ثبت شد.',
      },
    };
  }

  async updateListing(
    channelListingId: string,
    changes: Partial<ProductPayload> & { sellerId?: string; organizationId?: string }
  ): Promise<ListingResult> {
    await mockMarketplaceStore.simulateLatency();
    mockMarketplaceStore.checkChaos(this.channel);

    const existing = mockMarketplaceStore.getListing(channelListingId);
    const orgId = changes.organizationId || changes.sellerId || 'seller-demo-uuid-1';
    const tokenRec = basalamMockServer.getActiveTokenForOrg(orgId);
    const numericId = Number(channelListingId.replace(/^BS-/i, ''));

    if (tokenRec && Number.isFinite(numericId)) {
      basalamMockServer.updateProduct(tokenRec.accessToken, numericId, {
        name: changes.title,
        description: changes.description,
        primary_price: changes.basePrice ? tomanToBasalam(changes.basePrice) : undefined,
        stock: changes.inventoryQuantity,
      });
    }

    if (!existing) {
      // If product exists in seed/memory before mockStore reset, still return clean updated price
      const updatedPrice = changes.basePrice ? tomanToBasalam(changes.basePrice) : undefined;
      return {
        success: true,
        channelListingId,
        status: 'LIVE',
        channelPrice: updatedPrice,
        currency: 'TOMAN',
      };
    }

    if (changes.title) existing.title = changes.title;
    if (changes.description) existing.description = changes.description;
    if (changes.basePrice) existing.channelPrice = tomanToBasalam(changes.basePrice);
    if (changes.inventoryQuantity !== undefined) existing.inventoryQuantity = changes.inventoryQuantity;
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

    const numericId = Number(channelListingId.replace(/^BS-/i, ''));
    if (Number.isFinite(numericId)) {
      const bp = basalamMockServer.getProductById(numericId);
      if (bp) bp.primary_price = price;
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

export class BasalamAdapter extends BasalamMockProvider {}
