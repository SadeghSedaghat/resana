import { NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import {
  createScopedDAL,
  globalMemoryStore,
  prisma,
  ListingStatus,
  SyncJobStatus,
  ChannelType,
} from '@resana/db';
import { CATEGORIES, decryptCredentials } from '@resana/shared';
import { mockMarketplaceStore, basalamMockServer, BASALAM_OAUTH_CLIENT } from '@resana/adapters';

function maskEncryptedPayload(raw?: string | null): string | null {
  if (!raw) return null;
  if (raw.length <= 28) return `${raw.slice(0, 8)}••••`;
  return `${raw.slice(0, 18)}••••${raw.slice(-10)}`;
}

async function getRawEncryptedCredentials(organizationId: string): Promise<string | null> {
  if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
    try {
      const record = await prisma.marketplaceConnection.findUnique({
        where: {
          organizationId_provider: {
            organizationId,
            provider: ChannelType.BASALAM,
          },
        },
        select: { encryptedCredentials: true },
      });
      if (record?.encryptedCredentials) {
        return record.encryptedCredentials;
      }
    } catch {
      // Fallback to memory store inspection below
    }
  }

  const memAcc = globalMemoryStore.accounts.get(`${organizationId}:BASALAM`);
  return memAcc?.encryptedCredentials || null;
}

function evaluateEncryptionSecurity(params: {
  connectionStatus: string;
  rawEncrypted: string | null;
  simulatedFailureMode: string;
}): {
  level: 'HIGH' | 'LOW';
  labelFa: 'بالا' | 'پایین';
  issueReasonFa: string | null;
  parsedCreds: Record<string, any> | null;
} {
  if (params.connectionStatus !== 'CONNECTED') {
    return {
      level: 'LOW',
      labelFa: 'پایین',
      issueReasonFa:
        'اتصال OAuth2 فروشگاه رسانا به غرفه باسلام برقرار نیست. برای حفاظت کامل اطلاعات، فرآیند اتصال رسمی باسلام را انجام دهید.',
      parsedCreds: null,
    };
  }

  if (params.simulatedFailureMode === 'AUTH') {
    return {
      level: 'LOW',
      labelFa: 'پایین',
      issueReasonFa: 'توکن دسترسی غرفه باسلام نامعتبر یا منقضی شده است و نیاز به صدور مجدد توکن دارد.',
      parsedCreds: null,
    };
  }

  if (!params.rawEncrypted || params.rawEncrypted.split(':').length !== 3) {
    return {
      level: 'LOW',
      labelFa: 'پایین',
      issueReasonFa: 'قفل رمزنگاری توکن یافت نشد یا ساختار آن ناقص است.',
      parsedCreds: null,
    };
  }

  try {
    const decrypted = decryptCredentials(params.rawEncrypted);
    if (!decrypted || decrypted.trim().length === 0) {
      return {
        level: 'LOW',
        labelFa: 'پایین',
        issueReasonFa: 'محتوای رمزنگاری‌شده اتصال خالی است و باید بازسازی شود.',
        parsedCreds: null,
      };
    }
    let parsedCreds: Record<string, any> | null = null;
    try {
      parsedCreds = JSON.parse(decrypted);
    } catch {
      parsedCreds = null;
    }
    return {
      level: 'HIGH',
      labelFa: 'بالا',
      issueReasonFa: null,
      parsedCreds,
    };
  } catch {
    return {
      level: 'LOW',
      labelFa: 'پایین',
      issueReasonFa: 'رمزگشایی توکن امنیتی غرفه با خطا مواجه شد. با کلیک روی دکمه تعمیر، توکن جدید بسازید.',
      parsedCreds: null,
    };
  }
}

export async function GET() {
  const seller = await getCurrentSeller();

  if (!seller) {
    return NextResponse.json({
      authenticated: false,
      booth: null,
      connection: null,
      products: [],
      stats: null,
      recentOrders: [],
      apiTraces: [],
    });
  }

  const dal = createScopedDAL(seller.organizationId);
  const [accounts, listings, jobs, orders, allProducts, rawEncryptedCredentials] = await Promise.all([
    dal.getChannelAccounts(),
    dal.getAllListings(),
    dal.getAllSyncJobs(),
    dal.getOrders({ sourceProvider: ChannelType.BASALAM }),
    dal.getProducts({ status: 'ACTIVE' as any }),
    getRawEncryptedCredentials(seller.organizationId),
  ]);

  const basalamAccount = accounts.find((a) => a.channel === ChannelType.BASALAM);
  const basalamListings = listings.filter((l) => l.channel === ChannelType.BASALAM);
  const basalamJobs = jobs.filter((j) => j.provider === ChannelType.BASALAM);

  const visibleListings = basalamListings.filter(
    (l) => l.status === ListingStatus.LIVE || l.status === ListingStatus.PENDING_REVIEW
  );

  const pendingJobs = basalamJobs.filter(
    (j) => j.status === SyncJobStatus.PENDING || j.status === SyncJobStatus.PROCESSING
  ).length;
  const failedJobs = basalamJobs.filter((j) => j.status === SyncJobStatus.FAILED).length;
  const lastFailedJob = basalamJobs.find((j) => j.status === SyncJobStatus.FAILED);

  const simulatedFailureMode = mockMarketplaceStore.config.simulatedFailures.BASALAM || 'NONE';
  const connectionStatus = basalamAccount?.status || 'DISCONNECTED';
  const securityEval = evaluateEncryptionSecurity({
    connectionStatus,
    rawEncrypted: rawEncryptedCredentials,
    simulatedFailureMode,
  });

  const vendorMeta = basalamMockServer.getVendorInfoForOrg(
    seller.organizationId,
    seller.organizationName || seller.storeName
  );
  const numericVendorId = securityEval.parsedCreds?.vendor_id || vendorMeta.vendorId;
  const oauthScopes =
    typeof securityEval.parsedCreds?.scope === 'string'
      ? securityEval.parsedCreds.scope.split(/\s+/).filter(Boolean)
      : BASALAM_OAUTH_CLIENT.default_scopes;

  const categoryMap = new Map(CATEGORIES.map((c) => [c.id, c.nameFa]));

  const boothProducts = visibleListings.map((listing) => {
    const p = listing.product;
    const price = p.basePrice;
    const originalPrice = p.originalPrice;
    const discountPercent =
      originalPrice && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

    const numericBsId = Number(String(listing.channelListingId || '').replace(/^BS-/i, ''));
    const mockServerProduct = Number.isFinite(numericBsId)
      ? basalamMockServer.getProductById(numericBsId)
      : undefined;

    return {
      id: p.id,
      listingId: listing.id,
      externalId: listing.channelListingId || `BS-${p.sku}`,
      sku: p.sku,
      title: p.title,
      description: p.description,
      price,
      originalPrice,
      discountPercent,
      stock: p.inventoryQuantity,
      categoryId: p.categoryId,
      categoryNameFa: categoryMap.get(p.categoryId) || 'سایر کالاها',
      images: p.images?.map((img) => img.url) || [],
      status: listing.status,
      productStatus: p.status,
      lastSyncedAt: listing.lastSyncedAt,
      salamApiPayload: {
        vendor_id: numericVendorId,
        name: p.title,
        photo: mockServerProduct?.photo?.id || 238300331,
        photos: mockServerProduct?.photos?.map((ph) => ph.id) || [238300331],
        brief: p.description.slice(0, 140),
        description: p.description,
        preparation_days: mockServerProduct?.preparation_days ?? 2,
        weight: mockServerProduct?.weight ?? 500,
        package_weight: mockServerProduct?.package_weight ?? 600,
        primary_price: price,
        stock: p.inventoryQuantity,
        sku: p.sku,
        category_id: p.categoryId,
      },
    };
  });

  const totalSalesToman = orders.reduce((acc, ord) => acc + ord.totalAmount, 0);

  return NextResponse.json({
    authenticated: true,
    seller: {
      organizationName: seller.organizationName,
      storeName: seller.storeName,
      email: seller.email,
      role: seller.role,
    },
    booth: {
      vendorId: numericVendorId,
      vendorIdentifier: vendorMeta.vendorIdentifier,
      vendorName: seller.organizationName || seller.storeName || 'غرفه رسانا شاپ',
      city: 'تهران',
      rating: 4.9,
      reviewsCount: 128 + orders.length,
      followersCount: 412,
      satisfactionPercent: 98,
      isSimulated: true,
      docsUrl: 'https://developers.basalam.com',
      scopes: oauthScopes,
    },
    connection: {
      provider: 'BASALAM',
      status: connectionStatus,
      oauthFlow: securityEval.parsedCreds?.oauth_flow || 'authorization_code',
      clientId: BASALAM_OAUTH_CLIENT.client_id,
      tokenType: securityEval.parsedCreds?.token_type || 'Bearer',
      expiresAt: securityEval.parsedCreds?.expires_at || null,
      connectedAt: basalamAccount?.connectedAt || null,
      lastSyncedAt: basalamAccount?.lastSyncedAt || null,
      lastError: basalamAccount?.lastError || lastFailedJob?.errorMessage || null,
      encryptionAlgorithm: 'AES-256-GCM',
      encryptedTokenPreview: maskEncryptedPayload(rawEncryptedCredentials),
      encryptionLevel: securityEval.level,
      encryptionLevelLabel: securityEval.labelFa,
      encryptionIssueReason: securityEval.issueReasonFa,
      syncedProducts: boothProducts.length,
      syncableRasanaProductsCount: allProducts.length,
      pendingJobs,
      failedJobs,
      simulatedFailureMode,
    },
    products: boothProducts,
    stats: {
      ordersCount: orders.length,
      totalSalesToman,
    },
    recentOrders: orders.slice(0, 5).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      totalAmount: o.totalAmount,
      status: o.status,
      orderedAt: o.orderedAt,
      customerName: o.customer?.name || 'خریدار باسلام',
    })),
    apiTraces: basalamMockServer.getApiTraces(12),
  });
}
