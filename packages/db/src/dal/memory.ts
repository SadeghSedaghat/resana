import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  IScopedDAL,
  ScopedProduct,
  ScopedListing,
  ScopedChannelAccount,
  ScopedSyncJob,
  ScopedSyncLog,
  ScopedOrder,
  ScopedOrderItem,
  ScopedActivityLog,
  ScopedImportJob,
  ScopedAIGeneration,
  ScopedOrganization,
  ScopedOrganizationMember,
  CreateProductInput,
  UpdateProductInput,
  ProductQueryParams,
  CreateOrderInput,
  OrderQueryParams,
  TenantAccessDeniedError,
} from '../types';
import {
  ChannelType,
  ProductStatus,
  ListingStatus,
  SyncJobType,
  SyncJobStatus,
  LogLevel,
  OrderStatus,
  PaymentStatus,
  RoleName,
  ImportJobStatus,
  AIContentStatus,
} from '@prisma/client';
import {
  encryptCredentials,
  decryptCredentials,
  DEMO_SELLER,
  DEMO_ACCOUNTS,
  multiplyMoney,
  sumMoney,
} from '@resana/shared';
import { SEED_PRODUCTS, SEED_ORDERS } from '../seed-data';

export interface MemoryStore {
  sellers: Map<string, any>; // Legacy alias + User records
  users: Map<string, any>;
  organizations: Map<string, any>;
  members: Map<string, any>; // key: `${userId}:${organizationId}`
  passwordResetTokens: Map<string, any>; // key: tokenHash
  products: Map<string, any>;
  images: Map<string, any[]>;
  attributes: Map<string, any[]>;
  accounts: Map<string, any>; // key: `${organizationId}:${channel}`
  listings: Map<string, any>; // key: listing.id
  jobs: Map<string, any>;
  logs: any[];
  customers: Map<string, any>;
  orders: Map<string, any>;
  activityLogs: any[];
  importJobs: Map<string, any>;
  aiGenerations: Map<string, any>;
}

const globalForMemory = globalThis as unknown as {
  __resana_memory_store__?: MemoryStore;
  __resana_db_loaded__?: boolean;
};

export const globalMemoryStore: MemoryStore =
  globalForMemory.__resana_memory_store__ ??
  (globalForMemory.__resana_memory_store__ = {
    sellers: new Map(),
    users: new Map(),
    organizations: new Map(),
    members: new Map(),
    passwordResetTokens: new Map(),
    products: new Map(),
    images: new Map(),
    attributes: new Map(),
    accounts: new Map(),
    listings: new Map(),
    jobs: new Map(),
    logs: [],
    customers: new Map(),
    orders: new Map(),
    activityLogs: [],
    importJobs: new Map(),
    aiGenerations: new Map(),
  });

function getStoreFilePath(): string {
  let curr = process.cwd();
  for (let i = 0; i < 4; i++) {
    if (fs.existsSync(path.join(curr, 'pnpm-workspace.yaml'))) {
      const dataDir = path.join(curr, 'data');
      if (!fs.existsSync(dataDir)) {
        try {
          fs.mkdirSync(dataDir, { recursive: true });
        } catch { }
      }
      return path.join(dataDir, 'resana-db.json');
    }
    const parent = path.dirname(curr);
    if (parent === curr) break;
    curr = parent;
  }
  const fallbackDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(fallbackDir)) {
    try {
      fs.mkdirSync(fallbackDir, { recursive: true });
    } catch { }
  }
  return path.join(fallbackDir, 'resana-db.json');
}

function makeScryptHash(password: string, fixedSalt?: string): string {
  const salt = fixedSalt || crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt}:${derivedKey.toString('hex')}`;
}

export function saveStoreToDisk(): void {
  if (process.env.NODE_ENV === 'test' && process.env.RESANA_PERSIST_TEST !== 'true') {
    // Still persist if test explicitly tests persistence (persistence.test.ts runs in vitest)
  }
  try {
    const filePath = getStoreFilePath();
    const serialized = {
      initialized: true,
      sellers: Array.from(globalMemoryStore.sellers.entries()),
      users: Array.from(globalMemoryStore.users.entries()),
      organizations: Array.from(globalMemoryStore.organizations.entries()),
      members: Array.from(globalMemoryStore.members.entries()),
      passwordResetTokens: Array.from(globalMemoryStore.passwordResetTokens.entries()),
      products: Array.from(globalMemoryStore.products.entries()),
      images: Array.from(globalMemoryStore.images.entries()),
      attributes: Array.from(globalMemoryStore.attributes.entries()),
      accounts: Array.from(globalMemoryStore.accounts.entries()),
      listings: Array.from(globalMemoryStore.listings.entries()),
      jobs: Array.from(globalMemoryStore.jobs.entries()),
      logs: globalMemoryStore.logs,
      customers: Array.from(globalMemoryStore.customers.entries()),
      orders: Array.from(globalMemoryStore.orders.entries()),
      activityLogs: globalMemoryStore.activityLogs,
      importJobs: Array.from(globalMemoryStore.importJobs.entries()),
      aiGenerations: Array.from(globalMemoryStore.aiGenerations.entries()),
    };
    fs.writeFileSync(filePath, JSON.stringify(serialized, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[MemoryStore] Failed to write persistent store to disk:', err);
  }
}

function seedCoreAccountsAndOrgs() {
  const now = new Date();
  const mainOrgId = 'seller-demo-uuid-1';
  const secondOrgId = 'org-avas-crafts';
  const otherOrgId = DEMO_ACCOUNTS.OTHER_TENANT.organizationId;

  if (!globalMemoryStore.organizations.has(mainOrgId)) {
    globalMemoryStore.organizations.set(mainOrgId, {
      id: mainOrgId,
      name: DEMO_ACCOUNTS.OWNER.organizationName,
      slug: 'rasana-electronics',
      plan: 'PRO_MVP',
      syncIntervalMinutes: 30,
      createdAt: now,
      updatedAt: now,
    });
  }
  if (!globalMemoryStore.organizations.has(secondOrgId)) {
    globalMemoryStore.organizations.set(secondOrgId, {
      id: secondOrgId,
      name: 'گالری صنایع دستی آوا',
      slug: 'ava-handicrafts',
      plan: 'PRO_MVP',
      syncIntervalMinutes: 60,
      createdAt: now,
      updatedAt: now,
    });
  }
  if (!globalMemoryStore.organizations.has(otherOrgId)) {
    globalMemoryStore.organizations.set(otherOrgId, {
      id: otherOrgId,
      name: DEMO_ACCOUNTS.OTHER_TENANT.organizationName,
      slug: 'pars-digital',
      plan: 'STARTER',
      syncIntervalMinutes: 60,
      createdAt: now,
      updatedAt: now,
    });
  }

  const accountsToEnsure = [
    { ...DEMO_ACCOUNTS.OWNER, salt: 'd9e03f8a91b2c4e5' },
    { ...DEMO_ACCOUNTS.OPERATOR, salt: 'a1b2c3d4e5f60718' },
    { ...DEMO_ACCOUNTS.OTHER_TENANT, salt: 'c3d4e5f60718293a' },
  ];

  for (const acc of accountsToEnsure) {
    const passwordHash = makeScryptHash(acc.password, acc.salt);
    const orgId = acc.id === DEMO_ACCOUNTS.OTHER_TENANT.id ? otherOrgId : mainOrgId;

    const userRecord = {
      id: acc.id,
      email: acc.email,
      passwordHash,
      name: acc.name,
      storeName: acc.organizationName,
      createdAt: now,
      updatedAt: now,
    };

    globalMemoryStore.users.set(acc.id, userRecord);
    globalMemoryStore.sellers.set(acc.id, userRecord);

    const memberKey = `${acc.id}:${orgId}`;
    if (!globalMemoryStore.members.has(memberKey)) {
      globalMemoryStore.members.set(memberKey, {
        id: `mem-${acc.id}-${orgId}`,
        userId: acc.id,
        organizationId: orgId,
        role: acc.role,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // Give demo owner access to second org so Organization Switcher works immediately
  const ownerSecondKey = `${DEMO_ACCOUNTS.OWNER.id}:${secondOrgId}`;
  if (!globalMemoryStore.members.has(ownerSecondKey)) {
    globalMemoryStore.members.set(ownerSecondKey, {
      id: `mem-demo-${secondOrgId}`,
      userId: DEMO_ACCOUNTS.OWNER.id,
      organizationId: secondOrgId,
      role: RoleName.OWNER,
      createdAt: now,
      updatedAt: now,
    });
  }
}

function seedOrdersAndLogsForOrg(orgId: string) {
  const existingOrders = Array.from(globalMemoryStore.orders.values()).filter(
    (o) => o.organizationId === orgId
  );
  if (existingOrders.length === 0) {
    for (let i = 0; i < SEED_ORDERS.length; i++) {
      const ord = SEED_ORDERS[i];
      const orderId = `ord-seed-${orgId}-${i + 1}`;
      const customerId = `cust-seed-${orgId}-${i + 1}`;
      const orderedAt = new Date(Date.now() - ord.daysAgo * 86400000);

      globalMemoryStore.customers.set(customerId, {
        id: customerId,
        organizationId: orgId,
        name: ord.customerName,
        phone: ord.customerPhone,
        email: null,
        city: ord.customerCity,
        address: ord.shippingAddress,
      });

      const items: ScopedOrderItem[] = ord.items.map((item, idx) => {
        const matchedProd = Array.from(globalMemoryStore.products.values()).find(
          (p) => p.organizationId === orgId && p.sku === item.sku
        );
        return {
          id: `oi-${orderId}-${idx + 1}`,
          orderId,
          productId: matchedProd?.id || null,
          sku: item.sku,
          title: item.title,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: multiplyMoney(item.unitPrice, item.quantity),
        };
      });

      const totalAmount = sumMoney(items.map((it) => it.totalPrice));

      globalMemoryStore.orders.set(orderId, {
        id: orderId,
        organizationId: orgId,
        customerId,
        orderNumber: ord.orderNumber,
        sourceProvider: ord.sourceProvider,
        externalOrderId: ord.externalOrderId,
        status: ord.status,
        paymentStatus: ord.paymentStatus,
        totalAmount,
        shippingMethod: ord.shippingMethod,
        trackingCode: ord.trackingCode,
        shippingAddress: ord.shippingAddress,
        notes: null,
        orderedAt,
        createdAt: orderedAt,
        updatedAt: orderedAt,
        items,
      });
    }
  }

  // Seed SyncJobs if empty for this org
  const existingJobs = Array.from(globalMemoryStore.jobs.values()).filter(
    (j) => j.organizationId === orgId
  );
  if (existingJobs.length === 0) {
    const orgListings = Array.from(globalMemoryStore.listings.values()).filter((l) => {
      const p = globalMemoryStore.products.get(l.productId);
      return p && p.organizationId === orgId;
    });

    orgListings.slice(0, 6).forEach((l, idx) => {
      const jobId = `job-seed-${orgId}-${idx + 1}`;
      const isFailed = l.status === ListingStatus.FAILED;
      const isPending = l.status === ListingStatus.QUEUED;
      const startedAt = new Date(Date.now() - (idx + 1) * 1800000);
      const completedAt = isPending ? null : new Date(startedAt.getTime() + 1400);

      globalMemoryStore.jobs.set(jobId, {
        id: jobId,
        organizationId: orgId,
        listingId: l.id,
        provider: l.channel,
        type: SyncJobType.CREATE,
        payload: JSON.stringify({ productId: l.productId, channel: l.channel }),
        attempts: isFailed ? 3 : 1,
        maxRetries: 3,
        status: isFailed
          ? SyncJobStatus.FAILED
          : isPending
            ? SyncJobStatus.PENDING
            : SyncJobStatus.COMPLETED,
        idempotencyKey: `seed-idemp-${l.id}-${idx}`,
        errorMessage: isFailed ? l.lastError || 'خطای ۵۰۳ در اتصال به وب‌سرویس شبیه‌ساز' : null,
        result: isFailed ? null : JSON.stringify({ status: l.status, externalId: l.channelListingId }),
        startedAt,
        completedAt,
        createdAt: startedAt,
        updatedAt: completedAt || startedAt,
      });
    });
  }

  // Seed initial activity logs
  const existingActivities = globalMemoryStore.activityLogs.filter(
    (a) => a.organizationId === orgId
  );
  if (existingActivities.length === 0) {
    const samples = [
      {
        action: 'USER_LOGIN',
        resource: 'Auth',
        resourceId: DEMO_ACCOUNTS.OWNER.id,
        result: 'SUCCESS',
        minutesAgo: 180,
        metadata: { method: 'credentials' },
      },
      {
        action: 'MARKETPLACE_CONNECT_DEMO',
        resource: 'MarketplaceConnection',
        resourceId: 'BASALAM',
        result: 'SUCCESS',
        minutesAgo: 150,
        metadata: { provider: 'BASALAM', mode: 'DEMO_MOCK' },
      },
      {
        action: 'PRODUCT_SYNC_COMPLETED',
        resource: 'SyncJob',
        resourceId: 'job-seed-1',
        result: 'SUCCESS',
        minutesAgo: 90,
        metadata: { provider: 'BASALAM', externalId: 'BS-883711' },
      },
      {
        action: 'ORDER_STATUS_UPDATED',
        resource: 'Order',
        resourceId: 'RSN-1404-1002',
        result: 'SUCCESS',
        minutesAgo: 45,
        metadata: { from: 'PROCESSING', to: 'SHIPPED' },
      },
      {
        action: 'PRODUCT_SYNC_FAILED',
        resource: 'SyncJob',
        resourceId: 'job-seed-divar',
        result: 'FAILURE',
        minutesAgo: 15,
        metadata: { provider: 'DIVAR', error: '503 Service Unavailable (Simulated)' },
      },
    ];

    samples.forEach((s, idx) => {
      globalMemoryStore.activityLogs.push({
        id: `act-seed-${orgId}-${idx + 1}`,
        organizationId: orgId,
        actorId: DEMO_ACCOUNTS.OWNER.id,
        actorEmail: DEMO_ACCOUNTS.OWNER.email,
        action: s.action,
        resource: s.resource,
        resourceId: s.resourceId,
        result: s.result,
        ipAddress: '127.0.0.1',
        metadata: s.metadata,
        createdAt: new Date(Date.now() - s.minutesAgo * 60000),
      });
    });
  }
}

export function loadStoreFromDisk(): void {
  try {
    const filePath = getStoreFilePath();
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content);

      if (data && (data.initialized === true || (Array.isArray(data.products) && data.products.length > 0))) {
        globalMemoryStore.sellers = new Map(
          (data.sellers || []).map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt) },
          ])
        );
        globalMemoryStore.users = new Map(
          (data.users || data.sellers || []).map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt) },
          ])
        );
        globalMemoryStore.organizations = new Map(
          (data.organizations || []).map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt) },
          ])
        );
        globalMemoryStore.members = new Map(
          (data.members || []).map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt || v.createdAt) },
          ])
        );
        globalMemoryStore.passwordResetTokens = new Map(
          (data.passwordResetTokens || []).map(([k, v]: [string, any]) => [
            k,
            {
              ...v,
              expiresAt: new Date(v.expiresAt),
              usedAt: v.usedAt ? new Date(v.usedAt) : null,
              createdAt: new Date(v.createdAt),
            },
          ])
        );

        globalMemoryStore.products = new Map(
          data.products.map(([k, v]: [string, any], idx: number) => [
            k,
            {
              ...v,
              organizationId: v.organizationId || v.sellerId || 'seller-demo-uuid-1',
              sellerId: v.sellerId || v.organizationId || 'seller-demo-uuid-1',
              sku: v.sku || `RSN-AUTO-${1000 + idx}`,
              originalPrice: v.originalPrice ?? null,
              inventoryQuantity: typeof v.inventoryQuantity === 'number' ? v.inventoryQuantity : 15,
              deletedAt: v.deletedAt ? new Date(v.deletedAt) : null,
              createdAt: new Date(v.createdAt),
              updatedAt: new Date(v.updatedAt),
            },
          ])
        );

        globalMemoryStore.images = new Map(data.images || []);
        globalMemoryStore.attributes = new Map(data.attributes || []);

        globalMemoryStore.accounts = new Map(
          (data.accounts || []).map(([k, v]: [string, any]) => [
            k,
            {
              ...v,
              organizationId: v.organizationId || v.sellerId,
              lastSyncedAt: v.lastSyncedAt ? new Date(v.lastSyncedAt) : null,
              connectedAt: v.connectedAt ? new Date(v.connectedAt) : new Date(),
              updatedAt: v.updatedAt ? new Date(v.updatedAt) : new Date(),
            },
          ])
        );

        // Deduplicate listings by id (fixing v1 dual-key storage)
        const listingMap = new Map<string, any>();
        for (const [, v] of data.listings || []) {
          if (v && v.id && !listingMap.has(v.id)) {
            listingMap.set(v.id, {
              ...v,
              lastSyncedAt: v.lastSyncedAt ? new Date(v.lastSyncedAt) : null,
              expiresAt: v.expiresAt ? new Date(v.expiresAt) : null,
              createdAt: new Date(v.createdAt),
              updatedAt: new Date(v.updatedAt),
            });
          }
        }
        globalMemoryStore.listings = listingMap;

        globalMemoryStore.jobs = new Map(
          (data.jobs || []).map(([k, v]: [string, any]) => [
            k,
            {
              ...v,
              organizationId: v.organizationId || 'seller-demo-uuid-1',
              provider: v.provider || 'DIGIKALA',
              maxRetries: v.maxRetries ?? 3,
              startedAt: v.startedAt ? new Date(v.startedAt) : new Date(v.createdAt),
              completedAt: v.completedAt ? new Date(v.completedAt) : null,
              createdAt: new Date(v.createdAt),
              updatedAt: new Date(v.updatedAt),
            },
          ])
        );

        globalMemoryStore.logs = (data.logs || []).map((l: any) => ({
          ...l,
          createdAt: new Date(l.createdAt),
        }));

        globalMemoryStore.customers = new Map(data.customers || []);
        globalMemoryStore.orders = new Map(
          (data.orders || []).map(([k, v]: [string, any]) => [
            k,
            {
              ...v,
              orderedAt: new Date(v.orderedAt),
              createdAt: new Date(v.createdAt),
              updatedAt: new Date(v.updatedAt),
            },
          ])
        );
        globalMemoryStore.activityLogs = (data.activityLogs || []).map((a: any) => ({
          ...a,
          createdAt: new Date(a.createdAt),
        }));
        globalMemoryStore.importJobs = new Map(
          (data.importJobs || []).map(([k, v]: [string, any]) => [
            k,
            {
              ...v,
              createdAt: new Date(v.createdAt),
              completedAt: v.completedAt ? new Date(v.completedAt) : null,
            },
          ])
        );
        globalMemoryStore.aiGenerations = new Map(
          (data.aiGenerations || []).map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt) },
          ])
        );

        seedCoreAccountsAndOrgs();
        if (!data.initialized) {
          seedOrdersAndLogsForOrg('seller-demo-uuid-1');
        }

        globalForMemory.__resana_db_loaded__ = true;
        return;
      }
    }
  } catch (err) {
    console.warn('[MemoryStore] Could not read existing store from disk, seeding default data:', err);
  }

  autoSeedDefaultData();
}

export function autoSeedDefaultData() {
  const sellerId = 'seller-demo-uuid-1';
  seedCoreAccountsAndOrgs();

  for (const ch of [ChannelType.BASALAM]) {
    const key = `${sellerId}:${ch}`;
    globalMemoryStore.accounts.set(key, {
      id: crypto.randomUUID(),
      sellerId,
      organizationId: sellerId,
      channel: ch,
      encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-${ch.toLowerCase()}`, mode: 'DEMO' })),
      status: 'CONNECTED',
      lastSyncedAt: new Date(Date.now() - 1800000),
      lastError: null,
      connectedAt: new Date(Date.now() - 86400000 * 14),
      updatedAt: new Date(),
    });
  }

  for (let i = 0; i < SEED_PRODUCTS.length; i++) {
    const p = SEED_PRODUCTS[i];
    const prodId = `prod-seed-${i + 1}`;
    const now = new Date(Date.now() - (7 - i) * 86400000);

    const prodRecord = {
      id: prodId,
      sellerId,
      organizationId: sellerId,
      sku: p.sku,
      title: p.title,
      description: p.description,
      basePrice: p.basePrice,
      originalPrice: p.originalPrice ?? null,
      inventoryQuantity: p.inventoryQuantity,
      categoryId: p.categoryId,
      status: p.status || ProductStatus.ACTIVE,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    globalMemoryStore.products.set(prodId, prodRecord);

    const imageRecords = p.images.map((img, idx) => ({
      id: `img-seed-${i + 1}-${idx + 1}`,
      productId: prodId,
      key: img.key,
      url: img.url,
      order: img.order,
      isPrimary: img.isPrimary,
    }));
    globalMemoryStore.images.set(prodId, imageRecords);

    if (p.attributes) {
      globalMemoryStore.attributes.set(
        prodId,
        p.attributes.map((a, idx) => ({ id: `attr-seed-${i + 1}-${idx + 1}`, productId: prodId, ...a }))
      );
    }

    for (const listing of p.listings) {
      const listingId = `listing-seed-${i + 1}-${listing.channel.toLowerCase()}`;
      const statusStr = String(listing.status);
      const lAny = listing as any;
      const listRecord = {
        id: listingId,
        productId: prodId,
        channel: listing.channel,
        channelListingId: listing.channelListingId,
        status: listing.status,
        externalPrice: p.basePrice,
        lastSyncedAt: listing.lastSyncedAt,
        lastError: lAny.lastError || null,
        rejectionReason: lAny.rejectionReason || null,
        expiresAt: null,
        createdAt: now,
        updatedAt: listing.lastSyncedAt || now,
      };

      globalMemoryStore.listings.set(listingId, listRecord);

      globalMemoryStore.logs.push({
        id: crypto.randomUUID(),
        jobId: null,
        listingId,
        level:
          statusStr === 'REJECTED' || statusStr === 'FAILED'
            ? LogLevel.ERROR
            : LogLevel.INFO,
        message:
          statusStr === 'LIVE'
            ? `محصول با موفقیت در باسلام منتشر شد.`
            : statusStr === 'PENDING_REVIEW'
              ? `محصول برای بازبینی در باسلام ارسال شد.`
              : lAny.rejectionReason || lAny.lastError || `وضعیت: ${statusStr}`,
        meta: JSON.stringify({ price: p.basePrice }),
        createdAt: listing.lastSyncedAt || now,
      });
    }
  }

  // Also seed isolated Org 2 & Second Org sample products
  const secondOrgId = 'org-avas-crafts';
  globalMemoryStore.products.set('prod-ava-1', {
    id: 'prod-ava-1',
    sellerId: secondOrgId,
    organizationId: secondOrgId,
    sku: 'AVA-CARPET-01',
    title: 'تابلو فرش دستباف تبریز طرح باغ ارم',
    description: 'تابلو فرش ابریشم و کرک دستباف اصیل تبریز با قاب چوب گردو و بافت ۴۵ رج.',
    basePrice: 18_500_000,
    originalPrice: 21_000_000,
    inventoryQuantity: 2,
    categoryId: 'cat-books',
    status: ProductStatus.ACTIVE,
    deletedAt: null,
    createdAt: new Date(Date.now() - 86400000 * 3),
    updatedAt: new Date(),
  });
  globalMemoryStore.images.set('prod-ava-1', [
    {
      id: 'img-ava-1',
      productId: 'prod-ava-1',
      key: 'ava-1.jpg',
      url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=60',
      order: 0,
      isPrimary: true,
    },
  ]);

  const otherOrgId = DEMO_ACCOUNTS.OTHER_TENANT.organizationId;
  globalMemoryStore.products.set('prod-pars-1', {
    id: 'prod-pars-1',
    sellerId: otherOrgId,
    organizationId: otherOrgId,
    sku: 'PARS-MON-27',
    title: 'مانیتور گیمینگ ۲۷ اینچ 4K محرمانه پارس دیجیتال',
    description: 'محصول اختصاصی سازمان دوم جهت تست ایزولاسیون مستاجران (Multi-tenant isolation).',
    basePrice: 24_000_000,
    originalPrice: null,
    inventoryQuantity: 5,
    categoryId: 'cat-digital',
    status: ProductStatus.ACTIVE,
    deletedAt: null,
    createdAt: new Date(Date.now() - 86400000 * 2),
    updatedAt: new Date(),
  });
  globalMemoryStore.images.set('prod-pars-1', [
    {
      id: 'img-pars-1',
      productId: 'prod-pars-1',
      key: 'pars-1.jpg',
      url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60',
      order: 0,
      isPrimary: true,
    },
  ]);

  seedOrdersAndLogsForOrg(sellerId);

  globalForMemory.__resana_db_loaded__ = true;
  saveStoreToDisk();
}

export async function resetOrganizationData(organizationId: string): Promise<void> {
  if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
    try {
      const { prisma } = await import('../client');
      await prisma.$transaction([
        prisma.aIContentGeneration.deleteMany({ where: { organizationId } }),
        prisma.importJob.deleteMany({ where: { organizationId } }),
        prisma.activityLog.deleteMany({ where: { organizationId } }),
        prisma.syncLog.deleteMany({ where: { mapping: { product: { organizationId } } } }),
        prisma.syncJob.deleteMany({ where: { organizationId } }),
        prisma.orderItem.deleteMany({ where: { order: { organizationId } } }),
        prisma.order.deleteMany({ where: { organizationId } }),
        prisma.customer.deleteMany({ where: { organizationId } }),
        prisma.marketplaceProductMapping.deleteMany({ where: { product: { organizationId } } }),
        prisma.marketplaceConnection.deleteMany({ where: { organizationId } }),
        prisma.productAttribute.deleteMany({ where: { product: { organizationId } } }),
        prisma.productImage.deleteMany({ where: { product: { organizationId } } }),
        prisma.product.deleteMany({ where: { organizationId } }),
      ]);
      return;
    } catch {
      // Fallback to memory store below when PostgreSQL is unavailable
    }
  }

  // Clear all data for this organization from memory store (preserving users & org memberships)
  const removedProductIds = new Set<string>();
  for (const [id, prod] of globalMemoryStore.products.entries()) {
    if ((prod.organizationId || prod.sellerId) === organizationId) {
      removedProductIds.add(id);
      globalMemoryStore.products.delete(id);
      globalMemoryStore.images.delete(id);
      globalMemoryStore.attributes.delete(id);
    }
  }

  const removedListingIds = new Set<string>();
  for (const [id, listing] of globalMemoryStore.listings.entries()) {
    if (removedProductIds.has(listing.productId)) {
      removedListingIds.add(id);
      globalMemoryStore.listings.delete(id);
    }
  }

  for (const [key, acc] of globalMemoryStore.accounts.entries()) {
    if ((acc.organizationId || acc.sellerId) === organizationId || key.startsWith(`${organizationId}:`)) {
      globalMemoryStore.accounts.delete(key);
    }
  }

  for (const [id, job] of globalMemoryStore.jobs.entries()) {
    if ((job.organizationId || job.sellerId) === organizationId || removedListingIds.has(job.listingId)) {
      globalMemoryStore.jobs.delete(id);
    }
  }

  globalMemoryStore.logs = globalMemoryStore.logs.filter((l) => !removedListingIds.has(l.listingId));

  for (const [id, ord] of globalMemoryStore.orders.entries()) {
    if ((ord.organizationId || ord.sellerId) === organizationId) {
      globalMemoryStore.orders.delete(id);
    }
  }

  for (const [id, cust] of globalMemoryStore.customers.entries()) {
    if ((cust.organizationId || cust.sellerId) === organizationId) {
      globalMemoryStore.customers.delete(id);
    }
  }

  for (const [id, imp] of globalMemoryStore.importJobs.entries()) {
    if (imp.organizationId === organizationId) {
      globalMemoryStore.importJobs.delete(id);
    }
  }

  for (const [id, gen] of globalMemoryStore.aiGenerations.entries()) {
    if (gen.organizationId === organizationId) {
      globalMemoryStore.aiGenerations.delete(id);
    }
  }

  globalMemoryStore.activityLogs = globalMemoryStore.activityLogs.filter(
    (a) => a.organizationId !== organizationId
  );

  globalForMemory.__resana_db_loaded__ = true;
  saveStoreToDisk();
}

if (!globalForMemory.__resana_db_loaded__ || globalMemoryStore.products.size === 0) {
  loadStoreFromDisk();
}

export class MemoryScopedDAL implements IScopedDAL {
  public readonly organizationId: string;

  constructor(public readonly sellerId: string) {
    if (!sellerId) {
      throw new Error('organizationId / sellerId is required to instantiate ScopedDAL');
    }
    this.organizationId = sellerId;
    if (globalMemoryStore.products.size === 0) {
      loadStoreFromDisk();
    }
  }

  private ensureLoaded() {
    if (globalMemoryStore.products.size === 0 && globalMemoryStore.organizations.size === 0) {
      loadStoreFromDisk();
    }
  }

  // ==================== Organization & Members ====================

  async getOrganization(): Promise<ScopedOrganization | null> {
    this.ensureLoaded();
    const org = globalMemoryStore.organizations.get(this.organizationId);
    return org ? { ...org } : null;
  }

  async updateOrganization(data: { name?: string; syncIntervalMinutes?: number }): Promise<ScopedOrganization> {
    this.ensureLoaded();
    const existing = globalMemoryStore.organizations.get(this.organizationId) || {
      id: this.organizationId,
      name: 'سازمان رسانا',
      slug: this.organizationId,
      plan: 'PRO_MVP',
      syncIntervalMinutes: 30,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const updated = {
      ...existing,
      name: data.name ?? existing.name,
      syncIntervalMinutes: data.syncIntervalMinutes ?? existing.syncIntervalMinutes,
      updatedAt: new Date(),
    };
    globalMemoryStore.organizations.set(this.organizationId, updated);
    saveStoreToDisk();
    return { ...updated };
  }

  async getMembers(): Promise<ScopedOrganizationMember[]> {
    this.ensureLoaded();
    const list: ScopedOrganizationMember[] = [];
    for (const m of globalMemoryStore.members.values()) {
      if (m.organizationId === this.organizationId) {
        const user = globalMemoryStore.users.get(m.userId);
        if (user) {
          list.push({
            id: m.id,
            userId: m.userId,
            organizationId: m.organizationId,
            role: m.role,
            user: { id: user.id, email: user.email, name: user.name },
            createdAt: m.createdAt,
          });
        }
      }
    }
    return list;
  }

  async addMember(input: {
    email: string;
    name: string;
    role: RoleName;
    passwordHash?: string;
  }): Promise<ScopedOrganizationMember> {
    this.ensureLoaded();
    const email = input.email.toLowerCase().trim();
    let user = Array.from(globalMemoryStore.users.values()).find(
      (u) => u.email.toLowerCase() === email
    );

    if (!user) {
      const userId = crypto.randomUUID();
      user = {
        id: userId,
        email,
        name: input.name,
        passwordHash: input.passwordHash || makeScryptHash('RasanaMember@2025!'),
        storeName: (await this.getOrganization())?.name || 'فروشگاه رسانا',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      globalMemoryStore.users.set(userId, user);
      globalMemoryStore.sellers.set(userId, user);
    }

    const memberKey = `${user.id}:${this.organizationId}`;
    const existing = globalMemoryStore.members.get(memberKey);
    const member = {
      id: existing ? existing.id : crypto.randomUUID(),
      userId: user.id,
      organizationId: this.organizationId,
      role: input.role,
      createdAt: existing ? existing.createdAt : new Date(),
      updatedAt: new Date(),
    };
    globalMemoryStore.members.set(memberKey, member);
    saveStoreToDisk();

    return {
      id: member.id,
      userId: user.id,
      organizationId: this.organizationId,
      role: member.role,
      user: { id: user.id, email: user.email, name: user.name },
      createdAt: member.createdAt,
    };
  }

  async updateMemberRole(memberId: string, role: RoleName): Promise<ScopedOrganizationMember> {
    this.ensureLoaded();
    for (const [key, m] of globalMemoryStore.members.entries()) {
      if (m.id === memberId) {
        if (m.organizationId !== this.organizationId) {
          throw new TenantAccessDeniedError();
        }
        m.role = role;
        m.updatedAt = new Date();
        globalMemoryStore.members.set(key, m);
        saveStoreToDisk();
        const user = globalMemoryStore.users.get(m.userId);
        return {
          id: m.id,
          userId: m.userId,
          organizationId: m.organizationId,
          role: m.role,
          user: { id: user.id, email: user.email, name: user.name },
          createdAt: m.createdAt,
        };
      }
    }
    throw new Error('عضو مورد نظر یافت نشد.');
  }

  async removeMember(memberId: string): Promise<boolean> {
    this.ensureLoaded();
    for (const [key, m] of globalMemoryStore.members.entries()) {
      if (m.id === memberId) {
        if (m.organizationId !== this.organizationId) {
          throw new TenantAccessDeniedError();
        }
        globalMemoryStore.members.delete(key);
        saveStoreToDisk();
        return true;
      }
    }
    return false;
  }

  // ==================== Products ====================

  async getProducts(params?: ProductQueryParams): Promise<ScopedProduct[]> {
    this.ensureLoaded();

    const list: ScopedProduct[] = [];
    for (const prod of globalMemoryStore.products.values()) {
      if ((prod.organizationId || prod.sellerId) !== this.organizationId) continue;
      if (prod.deletedAt) continue;
      if (params?.status && prod.status !== params.status) continue;
      if (params?.categoryId && prod.categoryId !== params.categoryId) continue;

      const qty = typeof prod.inventoryQuantity === 'number' ? prod.inventoryQuantity : 10;
      if (params?.stockFilter === 'OUT_OF_STOCK' && qty > 0) continue;
      if (params?.stockFilter === 'LOW_STOCK' && (qty === 0 || qty > 5)) continue;
      if (params?.stockFilter === 'IN_STOCK' && qty <= 0) continue;

      if (params?.search) {
        const q = params.search.trim().toLowerCase();
        const matchTitle = prod.title.toLowerCase().includes(q);
        const matchSku = (prod.sku || '').toLowerCase().includes(q);
        if (!matchTitle && !matchSku) continue;
      }

      const imgs = globalMemoryStore.images.get(prod.id) || [];
      const attrs = globalMemoryStore.attributes.get(prod.id) || [];
      const listings = await this.getListingsForProduct(prod.id);
      list.push({
        ...prod,
        organizationId: prod.organizationId || prod.sellerId,
        sku: prod.sku || `RSN-${prod.id.slice(0, 6).toUpperCase()}`,
        originalPrice: prod.originalPrice ?? null,
        inventoryQuantity: qty,
        images: [...imgs],
        attributes: [...attrs],
        listings,
      });
    }

    const dir = params?.sortDir === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      switch (params?.sortBy) {
        case 'price':
          return (a.basePrice - b.basePrice) * dir;
        case 'inventory':
          return (a.inventoryQuantity - b.inventoryQuantity) * dir;
        case 'title':
          return a.title.localeCompare(b.title, 'fa') * dir;
        default:
          return (a.createdAt.getTime() - b.createdAt.getTime()) * dir;
      }
    });
  }

  async getProductById(id: string): Promise<ScopedProduct | null> {
    this.ensureLoaded();

    const prod = globalMemoryStore.products.get(id);
    if (!prod) return null;
    if ((prod.organizationId || prod.sellerId) !== this.organizationId) {
      throw new TenantAccessDeniedError('این محصول متعلق به سازمان شما نیست.');
    }
    if (prod.deletedAt) return null;

    const imgs = globalMemoryStore.images.get(prod.id) || [];
    const attrs = globalMemoryStore.attributes.get(prod.id) || [];
    const listings = await this.getListingsForProduct(prod.id);
    return {
      ...prod,
      organizationId: prod.organizationId || prod.sellerId,
      sku: prod.sku || `RSN-${prod.id.slice(0, 6).toUpperCase()}`,
      originalPrice: prod.originalPrice ?? null,
      inventoryQuantity: typeof prod.inventoryQuantity === 'number' ? prod.inventoryQuantity : 10,
      images: [...imgs],
      attributes: [...attrs],
      listings,
    };
  }

  async getProductBySku(sku: string): Promise<ScopedProduct | null> {
    this.ensureLoaded();
    const target = sku.trim().toLowerCase();
    for (const prod of globalMemoryStore.products.values()) {
      if ((prod.organizationId || prod.sellerId) !== this.organizationId) continue;
      if (prod.deletedAt) continue;
      if ((prod.sku || '').toLowerCase() === target) {
        return this.getProductById(prod.id);
      }
    }
    return null;
  }

  async createProduct(data: CreateProductInput): Promise<ScopedProduct> {
    const id = crypto.randomUUID();
    const now = new Date();
    const sku =
      data.sku?.trim() ||
      `RSN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const existingSku = await this.getProductBySku(sku);
    if (existingSku) {
      throw new Error(`کد SKU «${sku}» قبلاً در این سازمان ثبت شده است.`);
    }

    const inventoryQuantity = data.inventoryQuantity ?? 10;
    const status =
      data.status ||
      (inventoryQuantity === 0 ? ProductStatus.OUT_OF_STOCK : ProductStatus.ACTIVE);

    const productRecord = {
      id,
      sellerId: this.organizationId,
      organizationId: this.organizationId,
      sku,
      title: data.title,
      description: data.description,
      basePrice: data.basePrice,
      originalPrice: data.originalPrice ?? null,
      inventoryQuantity,
      categoryId: data.categoryId,
      status,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    globalMemoryStore.products.set(id, productRecord);

    const imageRecords = data.images.map((img, idx) => ({
      id: img.id || crypto.randomUUID(),
      productId: id,
      key: img.key,
      url: img.url,
      order: img.order ?? idx,
      isPrimary: img.isPrimary ?? idx === 0,
    }));
    globalMemoryStore.images.set(id, imageRecords);

    const attrRecords = (data.attributes || []).map((attr) => ({
      id: attr.id || crypto.randomUUID(),
      productId: id,
      name: attr.name,
      value: attr.value,
    }));
    globalMemoryStore.attributes.set(id, attrRecords);

    saveStoreToDisk();

    return {
      ...productRecord,
      images: imageRecords,
      attributes: attrRecords,
      listings: [],
    };
  }

  async updateProduct(id: string, data: UpdateProductInput): Promise<ScopedProduct> {
    const prod = await this.getProductById(id);
    if (!prod) {
      throw new Error('محصول یافت نشد');
    }

    if (data.sku && data.sku !== prod.sku) {
      const dup = await this.getProductBySku(data.sku);
      if (dup && dup.id !== id) {
        throw new Error(`کد SKU «${data.sku}» تکراری است.`);
      }
    }

    const nextQty =
      data.inventoryQuantity !== undefined ? data.inventoryQuantity : prod.inventoryQuantity;
    let nextStatus = data.status ?? prod.status;
    if (data.inventoryQuantity !== undefined && data.status === undefined) {
      if (nextQty === 0 && prod.status === ProductStatus.ACTIVE) {
        nextStatus = ProductStatus.OUT_OF_STOCK;
      } else if (nextQty > 0 && prod.status === ProductStatus.OUT_OF_STOCK) {
        nextStatus = ProductStatus.ACTIVE;
      }
    }

    const updated = {
      ...prod,
      sku: data.sku ?? prod.sku,
      title: data.title ?? prod.title,
      description: data.description ?? prod.description,
      basePrice: data.basePrice ?? prod.basePrice,
      originalPrice:
        data.originalPrice !== undefined ? data.originalPrice : prod.originalPrice,
      inventoryQuantity: nextQty,
      categoryId: data.categoryId ?? prod.categoryId,
      status: nextStatus,
      updatedAt: new Date(),
    };
    globalMemoryStore.products.set(id, updated);

    if (data.images) {
      const imageRecords = data.images.map((img, idx) => ({
        id: img.id || crypto.randomUUID(),
        productId: id,
        key: img.key,
        url: img.url,
        order: img.order ?? idx,
        isPrimary: img.isPrimary ?? idx === 0,
      }));
      globalMemoryStore.images.set(id, imageRecords);
    }

    if (data.attributes) {
      const attrRecords = data.attributes.map((attr) => ({
        id: attr.id || crypto.randomUUID(),
        productId: id,
        name: attr.name,
        value: attr.value,
      }));
      globalMemoryStore.attributes.set(id, attrRecords);
    }

    saveStoreToDisk();

    return this.getProductById(id) as Promise<ScopedProduct>;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const prod = await this.getProductById(id); // validates ownership
    if (!prod) return false;
    const raw = globalMemoryStore.products.get(id);
    if (raw) {
      raw.deletedAt = new Date();
      raw.updatedAt = new Date();
      globalMemoryStore.products.set(id, raw);
    }
    saveStoreToDisk();
    return true;
  }

  async bulkUpdateProductStatus(ids: string[], status: ProductStatus): Promise<number> {
    let count = 0;
    for (const id of ids) {
      const prod = await this.getProductById(id);
      if (prod) {
        await this.updateProduct(id, { status });
        count++;
      }
    }
    return count;
  }

  async bulkDeleteProducts(ids: string[]): Promise<number> {
    let count = 0;
    for (const id of ids) {
      const ok = await this.deleteProduct(id);
      if (ok) count++;
    }
    return count;
  }

  // ==================== Channel Accounts / Integrations ====================

  async getChannelAccounts(): Promise<ScopedChannelAccount[]> {
    this.ensureLoaded();

    const list: ScopedChannelAccount[] = [];
    for (const acc of globalMemoryStore.accounts.values()) {
      if ((acc.organizationId || acc.sellerId) === this.organizationId) {
        list.push({
          id: acc.id,
          sellerId: this.organizationId,
          organizationId: this.organizationId,
          channel: acc.channel,
          status: acc.status,
          lastSyncedAt: acc.lastSyncedAt || null,
          lastError: acc.lastError || null,
          connectedAt: acc.connectedAt,
          updatedAt: acc.updatedAt,
        });
      }
    }
    return list;
  }

  async connectChannel(
    channel: ChannelType,
    rawCredentials: Record<string, unknown>
  ): Promise<ScopedChannelAccount> {
    const key = `${this.organizationId}:${channel}`;
    const encrypted = encryptCredentials(JSON.stringify(rawCredentials));
    const now = new Date();
    const existing = globalMemoryStore.accounts.get(key);

    const account = {
      id: existing ? existing.id : crypto.randomUUID(),
      sellerId: this.organizationId,
      organizationId: this.organizationId,
      channel,
      encryptedCredentials: encrypted,
      status: 'CONNECTED',
      lastSyncedAt: existing?.lastSyncedAt || null,
      lastError: null,
      connectedAt: existing ? existing.connectedAt : now,
      updatedAt: now,
    };
    globalMemoryStore.accounts.set(key, account);
    saveStoreToDisk();

    return {
      id: account.id,
      sellerId: account.sellerId,
      organizationId: account.organizationId,
      channel: account.channel,
      status: account.status,
      lastSyncedAt: account.lastSyncedAt,
      lastError: account.lastError,
      connectedAt: account.connectedAt,
      updatedAt: account.updatedAt,
    };
  }

  async disconnectChannel(channel: ChannelType): Promise<boolean> {
    const key = `${this.organizationId}:${channel}`;
    const acc = globalMemoryStore.accounts.get(key);
    if (acc) {
      acc.status = 'DISCONNECTED';
      acc.updatedAt = new Date();
      saveStoreToDisk();
      return true;
    }
    return false;
  }

  async updateChannelStatus(
    channel: ChannelType,
    data: { status?: string; lastSyncedAt?: Date | null; lastError?: string | null }
  ): Promise<void> {
    const key = `${this.organizationId}:${channel}`;
    const acc = globalMemoryStore.accounts.get(key);
    if (acc) {
      if (data.status !== undefined) acc.status = data.status;
      if (data.lastSyncedAt !== undefined) acc.lastSyncedAt = data.lastSyncedAt;
      if (data.lastError !== undefined) acc.lastError = data.lastError;
      acc.updatedAt = new Date();
      saveStoreToDisk();
    }
  }

  async getDecryptedCredentials(channel: ChannelType): Promise<Record<string, unknown> | null> {
    const key = `${this.organizationId}:${channel}`;
    const acc = globalMemoryStore.accounts.get(key);
    if (!acc || acc.status !== 'CONNECTED') return null;

    try {
      const dec = decryptCredentials(acc.encryptedCredentials);
      return JSON.parse(dec);
    } catch {
      return null;
    }
  }

  // ==================== Listings / Mappings ====================

  async getListingsForProduct(productId: string): Promise<ScopedListing[]> {
    const prod = globalMemoryStore.products.get(productId);
    if (!prod || (prod.organizationId || prod.sellerId) !== this.organizationId || prod.deletedAt) {
      return [];
    }

    const seen = new Set<string>();
    const list: ScopedListing[] = [];
    for (const listing of globalMemoryStore.listings.values()) {
      if (listing.productId === productId && !seen.has(listing.id)) {
        seen.add(listing.id);
        list.push({ ...listing });
      }
    }
    return list;
  }

  async getAllListings(): Promise<(ScopedListing & { product: ScopedProduct })[]> {
    this.ensureLoaded();

    const seen = new Set<string>();
    const list: (ScopedListing & { product: ScopedProduct })[] = [];
    for (const listing of globalMemoryStore.listings.values()) {
      if (seen.has(listing.id)) continue;
      const prod = globalMemoryStore.products.get(listing.productId);
      if (prod && (prod.organizationId || prod.sellerId) === this.organizationId && !prod.deletedAt) {
        const fullProd = await this.getProductById(prod.id);
        if (fullProd) {
          seen.add(listing.id);
          list.push({
            ...listing,
            product: fullProd,
          });
        }
      }
    }
    return list.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async getListingById(listingId: string): Promise<ScopedListing | null> {
    const listing = Array.from(globalMemoryStore.listings.values()).find(
      (l) => l.id === listingId
    );
    if (!listing) return null;
    const prod = globalMemoryStore.products.get(listing.productId);
    if (!prod || (prod.organizationId || prod.sellerId) !== this.organizationId) {
      throw new TenantAccessDeniedError('این لیست متعلق به سازمان شما نیست.');
    }
    return { ...listing };
  }

  async upsertListing(
    productId: string,
    channel: ChannelType,
    data: {
      channelListingId?: string;
      status: ListingStatus;
      externalPrice?: number | null;
      lastSyncedAt?: Date | null;
      lastError?: string | null;
      rejectionReason?: string | null;
      expiresAt?: Date | null;
    }
  ): Promise<ScopedListing> {
    await this.getProductById(productId); // verifies product ownership
    const existing = Array.from(globalMemoryStore.listings.values()).find(
      (l) => l.productId === productId && l.channel === channel
    );
    const now = new Date();

    const listing: ScopedListing = {
      id: existing ? existing.id : crypto.randomUUID(),
      productId,
      channel,
      channelListingId: data.channelListingId ?? existing?.channelListingId ?? null,
      status: data.status,
      externalPrice:
        data.externalPrice !== undefined ? data.externalPrice : (existing?.externalPrice ?? null),
      lastSyncedAt:
        data.lastSyncedAt !== undefined ? data.lastSyncedAt : (existing?.lastSyncedAt ?? null),
      lastError: data.lastError !== undefined ? data.lastError : (existing?.lastError ?? null),
      rejectionReason:
        data.rejectionReason !== undefined
          ? data.rejectionReason
          : (existing?.rejectionReason ?? null),
      expiresAt: data.expiresAt !== undefined ? data.expiresAt : (existing?.expiresAt ?? null),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    globalMemoryStore.listings.set(listing.id, listing);
    saveStoreToDisk();
    return listing;
  }

  // ==================== Sync Jobs & Logs ====================

  async createSyncJob(
    listingId: string | null,
    type: SyncJobType,
    payload: Record<string, unknown>,
    idempotencyKey: string,
    providerOverride?: ChannelType
  ): Promise<ScopedSyncJob> {
    let provider: ChannelType = providerOverride || ChannelType.MANUAL;
    if (listingId) {
      const listing = await this.getListingById(listingId); // verifies ownership
      if (listing) provider = listing.channel;
    }

    for (const job of globalMemoryStore.jobs.values()) {
      if (job.idempotencyKey === idempotencyKey) {
        if (job.organizationId !== this.organizationId) {
          throw new TenantAccessDeniedError();
        }
        return { ...job };
      }
    }

    const id = crypto.randomUUID();
    const now = new Date();
    const jobRecord: ScopedSyncJob = {
      id,
      organizationId: this.organizationId,
      listingId,
      provider,
      type,
      payload: JSON.stringify(payload),
      attempts: 0,
      maxRetries: 3,
      status: SyncJobStatus.PENDING,
      idempotencyKey,
      errorMessage: null,
      result: null,
      startedAt: null,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    globalMemoryStore.jobs.set(id, jobRecord);
    saveStoreToDisk();
    return jobRecord;
  }

  async getAllSyncJobs(params?: {
    provider?: ChannelType;
    status?: SyncJobStatus;
  }): Promise<ScopedSyncJob[]> {
    this.ensureLoaded();
    const list: ScopedSyncJob[] = [];
    for (const job of globalMemoryStore.jobs.values()) {
      if (job.organizationId !== this.organizationId) continue;
      if (params?.provider && job.provider !== params.provider) continue;
      if (params?.status && job.status !== params.status) continue;
      list.push({ ...job });
    }
    return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getSyncJobById(jobId: string): Promise<ScopedSyncJob | null> {
    this.ensureLoaded();
    const job = globalMemoryStore.jobs.get(jobId);
    if (!job) return null;
    if (job.organizationId !== this.organizationId) {
      throw new TenantAccessDeniedError('این جاب همگام‌سازی متعلق به سازمان شما نیست.');
    }
    return { ...job };
  }

  async updateSyncJob(
    jobId: string,
    data: Partial<
      Pick<
        ScopedSyncJob,
        'status' | 'attempts' | 'errorMessage' | 'result' | 'startedAt' | 'completedAt'
      >
    >
  ): Promise<ScopedSyncJob | null> {
    const existing = await this.getSyncJobById(jobId);
    if (!existing) return null;

    const updated: ScopedSyncJob = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };
    globalMemoryStore.jobs.set(jobId, updated);
    saveStoreToDisk();
    return updated;
  }

  async cancelSyncJob(jobId: string): Promise<ScopedSyncJob | null> {
    const existing = await this.getSyncJobById(jobId);
    if (!existing) return null;
    if (existing.status === SyncJobStatus.COMPLETED) {
      throw new Error('جاب تکمیل‌شده قابل لغو نیست.');
    }
    return this.updateSyncJob(jobId, {
      status: SyncJobStatus.CANCELLED,
      completedAt: new Date(),
    });
  }

  async getSyncJobs(listingId: string): Promise<ScopedSyncJob[]> {
    await this.getListingById(listingId); // verifies ownership
    const list: ScopedSyncJob[] = [];
    for (const job of globalMemoryStore.jobs.values()) {
      if (job.listingId === listingId && job.organizationId === this.organizationId) {
        list.push({ ...job });
      }
    }
    return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getSyncLogs(listingId: string): Promise<ScopedSyncLog[]> {
    await this.getListingById(listingId); // verifies ownership
    return globalMemoryStore.logs
      .filter((l) => l.listingId === listingId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async addSyncLog(
    listingId: string | null,
    level: LogLevel,
    message: string,
    meta?: Record<string, unknown>,
    jobId?: string
  ): Promise<ScopedSyncLog> {
    const log: ScopedSyncLog = {
      id: crypto.randomUUID(),
      jobId: jobId || null,
      listingId,
      level,
      message,
      meta: meta ? JSON.stringify(meta) : null,
      createdAt: new Date(),
    };
    globalMemoryStore.logs.push(log);
    saveStoreToDisk();
    return log;
  }

  // ==================== Orders ====================

  async getOrders(params?: OrderQueryParams): Promise<ScopedOrder[]> {
    this.ensureLoaded();
    const list: ScopedOrder[] = [];
    for (const ord of globalMemoryStore.orders.values()) {
      if (ord.organizationId !== this.organizationId) continue;
      if (params?.status && ord.status !== params.status) continue;
      if (params?.paymentStatus && ord.paymentStatus !== params.paymentStatus) continue;
      if (params?.sourceProvider && ord.sourceProvider !== params.sourceProvider) continue;

      const customer = globalMemoryStore.customers.get(ord.customerId);
      if (params?.search) {
        const q = params.search.trim().toLowerCase();
        const hitOrder = ord.orderNumber.toLowerCase().includes(q);
        const hitCust = customer?.name?.toLowerCase().includes(q) || customer?.phone?.includes(q);
        if (!hitOrder && !hitCust) continue;
      }

      list.push({ ...ord, customer });
    }
    return list.sort((a, b) => b.orderedAt.getTime() - a.orderedAt.getTime());
  }

  async getOrderById(id: string): Promise<ScopedOrder | null> {
    this.ensureLoaded();
    const ord = globalMemoryStore.orders.get(id);
    if (!ord) return null;
    if (ord.organizationId !== this.organizationId) {
      throw new TenantAccessDeniedError('این سفارش متعلق به سازمان شما نیست.');
    }
    const customer = globalMemoryStore.customers.get(ord.customerId);
    return { ...ord, customer };
  }

  async createOrder(input: CreateOrderInput): Promise<ScopedOrder> {
    const orderId = crypto.randomUUID();
    const customerId = crypto.randomUUID();
    const now = new Date();
    const orderNumber = `RSN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const customer = {
      id: customerId,
      organizationId: this.organizationId,
      name: input.customerName,
      phone: input.customerPhone,
      email: input.customerEmail ?? null,
      city: input.customerCity || 'تهران',
      address: input.shippingAddress,
    };
    globalMemoryStore.customers.set(customerId, customer);

    const items: ScopedOrderItem[] = input.items.map((item) => ({
      id: crypto.randomUUID(),
      orderId,
      productId: item.productId || null,
      sku: item.sku,
      title: item.title,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: multiplyMoney(item.unitPrice, item.quantity),
    }));

    const totalAmount = sumMoney(items.map((i) => i.totalPrice));

    const order: ScopedOrder = {
      id: orderId,
      organizationId: this.organizationId,
      customerId,
      orderNumber,
      sourceProvider: input.sourceProvider,
      externalOrderId: input.externalOrderId ?? null,
      status: input.status || OrderStatus.PENDING,
      paymentStatus: input.paymentStatus || PaymentStatus.PAID,
      totalAmount,
      shippingMethod: input.shippingMethod || 'پست پیشتاز',
      trackingCode: null,
      shippingAddress: input.shippingAddress,
      notes: input.notes ?? null,
      orderedAt: now,
      createdAt: now,
      updatedAt: now,
      customer,
      items,
    };

    globalMemoryStore.orders.set(orderId, order);
    saveStoreToDisk();
    return order;
  }

  async updateOrderStatus(
    id: string,
    data: { status: OrderStatus; trackingCode?: string; notes?: string }
  ): Promise<ScopedOrder> {
    const existing = await this.getOrderById(id);
    if (!existing) {
      throw new Error('سفارش یافت نشد.');
    }

    const updated: ScopedOrder = {
      ...existing,
      status: data.status,
      trackingCode: data.trackingCode !== undefined ? data.trackingCode : existing.trackingCode,
      notes: data.notes !== undefined ? data.notes : existing.notes,
      updatedAt: new Date(),
    };
    globalMemoryStore.orders.set(id, updated);
    saveStoreToDisk();
    return updated;
  }

  // ==================== Activity Logs ====================

  async addActivityLog(input: {
    actorId?: string | null;
    actorEmail?: string | null;
    action: string;
    resource: string;
    resourceId?: string | null;
    result?: 'SUCCESS' | 'FAILURE';
    ipAddress?: string | null;
    metadata?: Record<string, unknown> | null;
  }): Promise<ScopedActivityLog> {
    const entry: ScopedActivityLog = {
      id: crypto.randomUUID(),
      organizationId: this.organizationId,
      actorId: input.actorId ?? null,
      actorEmail: input.actorEmail ?? null,
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId ?? null,
      result: input.result || 'SUCCESS',
      ipAddress: input.ipAddress ?? null,
      metadata: input.metadata ?? null,
      createdAt: new Date(),
    };
    globalMemoryStore.activityLogs.push(entry);
    saveStoreToDisk();
    return entry;
  }

  async getActivityLogs(params?: {
    action?: string;
    resource?: string;
    result?: string;
    limit?: number;
  }): Promise<ScopedActivityLog[]> {
    this.ensureLoaded();
    let list = globalMemoryStore.activityLogs.filter(
      (a) => a.organizationId === this.organizationId
    );
    if (params?.action) list = list.filter((a) => a.action === params.action);
    if (params?.resource) list = list.filter((a) => a.resource === params.resource);
    if (params?.result) list = list.filter((a) => a.result === params.result);
    list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    if (params?.limit) list = list.slice(0, params.limit);
    return list;
  }

  // ==================== Import Jobs ====================

  async createImportJob(input: {
    userId: string;
    filename: string;
    format: string;
    status: ImportJobStatus;
    totalRows: number;
    validRows: number;
    importedRows: number;
    failedRows: number;
    errors: { row: number; sku?: string; message: string }[];
  }): Promise<ScopedImportJob> {
    const id = crypto.randomUUID();
    const now = new Date();
    const record: ScopedImportJob = {
      id,
      organizationId: this.organizationId,
      userId: input.userId,
      filename: input.filename,
      format: input.format,
      status: input.status,
      totalRows: input.totalRows,
      validRows: input.validRows,
      importedRows: input.importedRows,
      failedRows: input.failedRows,
      errors: input.errors,
      createdAt: now,
      completedAt: now,
    };
    globalMemoryStore.importJobs.set(id, record);
    saveStoreToDisk();
    return record;
  }

  async getImportJobs(): Promise<ScopedImportJob[]> {
    this.ensureLoaded();
    return Array.from(globalMemoryStore.importJobs.values())
      .filter((j) => j.organizationId === this.organizationId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // ==================== AI Content Generations ====================

  async createAIGeneration(input: {
    userId: string;
    productId?: string | null;
    providerMode: 'DEMO' | 'LIVE';
    taskType: string;
    promptInput: Record<string, unknown>;
    generatedOutput: Record<string, unknown>;
  }): Promise<ScopedAIGeneration> {
    const id = crypto.randomUUID();
    const now = new Date();
    const record: ScopedAIGeneration = {
      id,
      organizationId: this.organizationId,
      userId: input.userId,
      productId: input.productId ?? null,
      providerMode: input.providerMode,
      taskType: input.taskType,
      promptInput: input.promptInput,
      generatedOutput: input.generatedOutput,
      status: AIContentStatus.PENDING,
      createdAt: now,
      updatedAt: now,
    };
    globalMemoryStore.aiGenerations.set(id, record);
    saveStoreToDisk();
    return record;
  }

  async getAIGenerations(productId?: string): Promise<ScopedAIGeneration[]> {
    this.ensureLoaded();
    return Array.from(globalMemoryStore.aiGenerations.values())
      .filter(
        (g) =>
          g.organizationId === this.organizationId &&
          (!productId || g.productId === productId)
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async updateAIGenerationStatus(
    id: string,
    status: AIContentStatus,
    generatedOutput?: Record<string, unknown>
  ): Promise<ScopedAIGeneration | null> {
    const existing = globalMemoryStore.aiGenerations.get(id);
    if (!existing) return null;
    if (existing.organizationId !== this.organizationId) {
      throw new TenantAccessDeniedError();
    }
    const updated: ScopedAIGeneration = {
      ...existing,
      status,
      generatedOutput: generatedOutput ?? existing.generatedOutput,
      updatedAt: new Date(),
    };
    globalMemoryStore.aiGenerations.set(id, updated);
    saveStoreToDisk();
    return updated;
  }
}

// ============================================================================
// Auth & Multi-Organization Helpers (for auth/register/reset-password/switch-org)
// ============================================================================

export function findMemoryUserByEmail(email: string) {
  if (globalMemoryStore.users.size === 0) loadStoreFromDisk();
  const target = email.toLowerCase().trim();
  for (const user of globalMemoryStore.users.values()) {
    if (user.email.toLowerCase() === target && !user.deletedAt) {
      return user;
    }
  }
  return null;
}

export function getMemoryUserMemberships(userId: string) {
  if (globalMemoryStore.members.size === 0) loadStoreFromDisk();
  const list: { organizationId: string; organizationName: string; slug: string; role: RoleName }[] = [];
  for (const m of globalMemoryStore.members.values()) {
    if (m.userId === userId) {
      const org = globalMemoryStore.organizations.get(m.organizationId);
      if (org && !org.deletedAt) {
        list.push({
          organizationId: org.id,
          organizationName: org.name,
          slug: org.slug,
          role: m.role,
        });
      }
    }
  }
  return list;
}

export function createMemoryUserWithOrganization(input: {
  email: string;
  name: string;
  storeName: string;
  passwordHash: string;
}) {
  if (globalMemoryStore.users.size === 0) loadStoreFromDisk();
  const email = input.email.toLowerCase().trim();
  if (findMemoryUserByEmail(email)) {
    throw new Error('کاربری با این ایمیل قبلاً ثبت‌نام کرده است.');
  }

  const userId = crypto.randomUUID();
  const orgId = crypto.randomUUID();
  const now = new Date();

  const user = {
    id: userId,
    email,
    passwordHash: input.passwordHash,
    name: input.name,
    storeName: input.storeName,
    createdAt: now,
    updatedAt: now,
  };
  const org = {
    id: orgId,
    name: input.storeName,
    slug: `org-${orgId.slice(0, 8)}`,
    plan: 'PRO_MVP',
    syncIntervalMinutes: 30,
    createdAt: now,
    updatedAt: now,
  };
  const member = {
    id: crypto.randomUUID(),
    userId,
    organizationId: orgId,
    role: RoleName.OWNER,
    createdAt: now,
    updatedAt: now,
  };

  globalMemoryStore.users.set(userId, user);
  globalMemoryStore.sellers.set(userId, user);
  globalMemoryStore.organizations.set(orgId, org);
  globalMemoryStore.members.set(`${userId}:${orgId}`, member);
  saveStoreToDisk();

  return { user, org, role: RoleName.OWNER };
}

export function createMemoryPasswordResetToken(email: string): { token: string; userId: string } | null {
  const user = findMemoryUserByEmail(email);
  if (!user) return null;
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  globalMemoryStore.passwordResetTokens.set(tokenHash, {
    id: crypto.randomUUID(),
    userId: user.id,
    tokenHash,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
    usedAt: null,
    createdAt: new Date(),
  });
  saveStoreToDisk();
  return { token: rawToken, userId: user.id };
}

export function consumeMemoryPasswordResetToken(rawToken: string, newPasswordHash: string): boolean {
  if (globalMemoryStore.passwordResetTokens.size === 0) loadStoreFromDisk();
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const record = globalMemoryStore.passwordResetTokens.get(tokenHash);
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return false;
  }
  const user = globalMemoryStore.users.get(record.userId);
  if (!user) return false;

  user.passwordHash = newPasswordHash;
  user.updatedAt = new Date();
  record.usedAt = new Date();
  globalMemoryStore.users.set(user.id, user);
  globalMemoryStore.sellers.set(user.id, user);
  globalMemoryStore.passwordResetTokens.set(tokenHash, record);
  saveStoreToDisk();
  return true;
}
