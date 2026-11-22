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
  CreateProductInput,
  UpdateProductInput,
  TenantAccessDeniedError,
} from '../types';
import {
  ChannelType,
  ProductStatus,
  ListingStatus,
  SyncJobType,
  SyncJobStatus,
  LogLevel,
} from '@prisma/client';
import { encryptCredentials, decryptCredentials, DEMO_SELLER } from '@resana/shared';
import { SEED_PRODUCTS } from '../seed-data';

// Shared in-memory data store across sessions/instances
export interface MemoryStore {
  sellers: Map<string, any>;
  products: Map<string, any>;
  images: Map<string, any[]>;
  accounts: Map<string, any>; // key: `${sellerId}:${channel}`
  listings: Map<string, any>; // key: `${productId}:${channel}`
  jobs: Map<string, any>;
  logs: any[];
}

const globalForMemory = globalThis as unknown as {
  __resana_memory_store__?: MemoryStore;
  __resana_db_loaded__?: boolean;
};

export const globalMemoryStore: MemoryStore =
  globalForMemory.__resana_memory_store__ ??
  (globalForMemory.__resana_memory_store__ = {
    sellers: new Map(),
    products: new Map(),
    images: new Map(),
    accounts: new Map(),
    listings: new Map(),
    jobs: new Map(),
    logs: [],
  });

function getStoreFilePath(): string {
  let curr = process.cwd();
  for (let i = 0; i < 4; i++) {
    if (fs.existsSync(path.join(curr, 'pnpm-workspace.yaml'))) {
      const dataDir = path.join(curr, 'data');
      if (!fs.existsSync(dataDir)) {
        try {
          fs.mkdirSync(dataDir, { recursive: true });
        } catch {}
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
    } catch {}
  }
  return path.join(fallbackDir, 'resana-db.json');
}

export function saveStoreToDisk(): void {
  try {
    const filePath = getStoreFilePath();
    const serialized = {
      sellers: Array.from(globalMemoryStore.sellers.entries()),
      products: Array.from(globalMemoryStore.products.entries()),
      images: Array.from(globalMemoryStore.images.entries()),
      accounts: Array.from(globalMemoryStore.accounts.entries()),
      listings: Array.from(globalMemoryStore.listings.entries()),
      jobs: Array.from(globalMemoryStore.jobs.entries()),
      logs: globalMemoryStore.logs,
    };
    fs.writeFileSync(filePath, JSON.stringify(serialized, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[MemoryStore] Failed to write persistent store to disk:', err);
  }
}

export function loadStoreFromDisk(): void {
  try {
    const filePath = getStoreFilePath();
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content);

      if (data && Array.isArray(data.products) && data.products.length > 0) {
        globalMemoryStore.sellers = new Map(
          data.sellers.map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt) },
          ])
        );

        // Ensure demo seller has the valid 64-byte scrypt hash
        const demoSeller = globalMemoryStore.sellers.get('seller-demo-uuid-1');
        if (demoSeller) {
          const salt = 'd9e03f8a91b2c4e5';
          const derivedKey = crypto.scryptSync(DEMO_SELLER.password, salt, 64);
          demoSeller.passwordHash = `scrypt:${salt}:${derivedKey.toString('hex')}`;
        }

        globalMemoryStore.products = new Map(
          data.products.map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt) },
          ])
        );

        globalMemoryStore.images = new Map(data.images);

        globalMemoryStore.accounts = new Map(
          data.accounts.map(([k, v]: [string, any]) => [
            k,
            {
              ...v,
              connectedAt: v.connectedAt ? new Date(v.connectedAt) : null,
              updatedAt: v.updatedAt ? new Date(v.updatedAt) : new Date(),
            },
          ])
        );

        globalMemoryStore.listings = new Map(
          data.listings.map(([k, v]: [string, any]) => [
            k,
            {
              ...v,
              lastSyncedAt: v.lastSyncedAt ? new Date(v.lastSyncedAt) : null,
              expiresAt: v.expiresAt ? new Date(v.expiresAt) : null,
              createdAt: new Date(v.createdAt),
              updatedAt: new Date(v.updatedAt),
            },
          ])
        );

        globalMemoryStore.jobs = new Map(
          data.jobs.map(([k, v]: [string, any]) => [
            k,
            { ...v, createdAt: new Date(v.createdAt), updatedAt: new Date(v.updatedAt) },
          ])
        );

        globalMemoryStore.logs = (data.logs || []).map((l: any) => ({
          ...l,
          createdAt: new Date(l.createdAt),
        }));

        globalForMemory.__resana_db_loaded__ = true;
        return;
      }
    }
  } catch (err) {
    console.warn('[MemoryStore] Could not read existing store from disk, seeding default data:', err);
  }

  // Auto-seed default demo dataset if empty
  autoSeedDefaultData();
}

function autoSeedDefaultData() {
  const sellerId = 'seller-demo-uuid-1';
  const salt = 'd9e03f8a91b2c4e5';
  const derivedKey = crypto.scryptSync(DEMO_SELLER.password, salt, 64);
  const scryptHash = `scrypt:${salt}:${derivedKey.toString('hex')}`;

  globalMemoryStore.sellers.set(sellerId, {
    id: sellerId,
    email: DEMO_SELLER.email,
    passwordHash: scryptHash,
    name: DEMO_SELLER.name,
    storeName: DEMO_SELLER.storeName,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Connected accounts
  for (const ch of [ChannelType.DIGIKALA, ChannelType.BASALAM, ChannelType.DIVAR]) {
    const key = `${sellerId}:${ch}`;
    globalMemoryStore.accounts.set(key, {
      id: crypto.randomUUID(),
      sellerId,
      channel: ch,
      encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-${ch.toLowerCase()}` })),
      status: 'CONNECTED',
      connectedAt: new Date(),
      updatedAt: new Date(),
    });
  }

  // Seed default 7 products
  for (let i = 0; i < SEED_PRODUCTS.length; i++) {
    const p = SEED_PRODUCTS[i];
    const prodId = `prod-seed-${i + 1}`;
    const now = new Date(Date.now() - (7 - i) * 86400000);

    const prodRecord = {
      id: prodId,
      sellerId,
      title: p.title,
      description: p.description,
      basePrice: p.basePrice,
      categoryId: p.categoryId,
      status: ProductStatus.ACTIVE,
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

    for (const listing of p.listings) {
      const listingId = `listing-seed-${i + 1}-${listing.channel.toLowerCase()}`;
      const listRecord = {
        id: listingId,
        productId: prodId,
        channel: listing.channel,
        channelListingId: listing.channelListingId,
        status: listing.status,
        lastSyncedAt: listing.lastSyncedAt,
        lastError: (listing as any).lastError || null,
        rejectionReason: (listing as any).rejectionReason || null,
        expiresAt: listing.channel === ChannelType.DIVAR ? new Date(Date.now() + 30 * 86400000) : null,
        createdAt: now,
        updatedAt: listing.lastSyncedAt || now,
      };

      globalMemoryStore.listings.set(`${prodId}:${listing.channel}`, listRecord);
      globalMemoryStore.listings.set(listingId, listRecord);

      globalMemoryStore.logs.push({
        id: crypto.randomUUID(),
        jobId: null,
        listingId,
        level: listing.status === ListingStatus.REJECTED || listing.status === ListingStatus.FAILED ? LogLevel.ERROR : LogLevel.INFO,
        message:
          listing.status === ListingStatus.LIVE
            ? `محصول با موفقیت در ${listing.channel} منتشر شد.`
            : listing.status === ListingStatus.PENDING_REVIEW
            ? `محصول برای بازبینی ناظران ${listing.channel} ارسال شد.`
            : (listing as any).rejectionReason || (listing as any).lastError || `وضعیت: ${listing.status}`,
        meta: JSON.stringify({ price: p.basePrice }),
        createdAt: listing.lastSyncedAt || now,
      });
    }
  }

  globalForMemory.__resana_db_loaded__ = true;
  saveStoreToDisk();
}

// Initial load check
if (!globalForMemory.__resana_db_loaded__ || globalMemoryStore.products.size === 0) {
  loadStoreFromDisk();
}

export class MemoryScopedDAL implements IScopedDAL {
  constructor(public readonly sellerId: string) {
    if (!sellerId) {
      throw new Error('sellerId is required to instantiate ScopedDAL');
    }
    if (globalMemoryStore.products.size === 0) {
      loadStoreFromDisk();
    }
  }

  async getProducts(params?: { search?: string; categoryId?: string; status?: ProductStatus }): Promise<ScopedProduct[]> {
    if (globalMemoryStore.products.size === 0) {
      loadStoreFromDisk();
    }

    const list: ScopedProduct[] = [];
    for (const prod of globalMemoryStore.products.values()) {
      if (prod.sellerId !== this.sellerId) continue;
      if (params?.status && prod.status !== params.status) continue;
      if (params?.categoryId && prod.categoryId !== params.categoryId) continue;
      if (params?.search && !prod.title.includes(params.search)) continue;

      const imgs = globalMemoryStore.images.get(prod.id) || [];
      const listings = await this.getListingsForProduct(prod.id);
      list.push({
        ...prod,
        images: [...imgs],
        listings,
      });
    }
    return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getProductById(id: string): Promise<ScopedProduct | null> {
    if (globalMemoryStore.products.size === 0) {
      loadStoreFromDisk();
    }

    const prod = globalMemoryStore.products.get(id);
    if (!prod) return null;
    if (prod.sellerId !== this.sellerId) {
      throw new TenantAccessDeniedError('این محصول متعلق به حساب شما نیست.');
    }

    const imgs = globalMemoryStore.images.get(prod.id) || [];
    const listings = await this.getListingsForProduct(prod.id);
    return {
      ...prod,
      images: [...imgs],
      listings,
    };
  }

  async createProduct(data: CreateProductInput): Promise<ScopedProduct> {
    const id = crypto.randomUUID();
    const now = new Date();
    const productRecord = {
      id,
      sellerId: this.sellerId,
      title: data.title,
      description: data.description,
      basePrice: data.basePrice,
      categoryId: data.categoryId,
      status: data.status || ProductStatus.ACTIVE,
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

    saveStoreToDisk();

    return {
      ...productRecord,
      images: imageRecords,
      listings: [],
    };
  }

  async updateProduct(id: string, data: UpdateProductInput): Promise<ScopedProduct> {
    const prod = await this.getProductById(id);
    if (!prod) {
      throw new Error('محصول یافت نشد');
    }

    const updated = {
      ...prod,
      title: data.title ?? prod.title,
      description: data.description ?? prod.description,
      basePrice: data.basePrice ?? prod.basePrice,
      categoryId: data.categoryId ?? prod.categoryId,
      status: data.status ?? prod.status,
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

    saveStoreToDisk();

    return this.getProductById(id) as Promise<ScopedProduct>;
  }

  async deleteProduct(id: string): Promise<boolean> {
    await this.getProductById(id); // validates ownership
    globalMemoryStore.products.delete(id);
    globalMemoryStore.images.delete(id);
    saveStoreToDisk();
    return true;
  }

  async getChannelAccounts(): Promise<ScopedChannelAccount[]> {
    if (globalMemoryStore.accounts.size === 0) {
      loadStoreFromDisk();
    }

    const list: ScopedChannelAccount[] = [];
    for (const acc of globalMemoryStore.accounts.values()) {
      if (acc.sellerId === this.sellerId) {
        list.push({
          id: acc.id,
          sellerId: acc.sellerId,
          channel: acc.channel,
          status: acc.status,
          connectedAt: acc.connectedAt,
          updatedAt: acc.updatedAt,
        });
      }
    }
    return list;
  }

  async connectChannel(channel: ChannelType, rawCredentials: Record<string, unknown>): Promise<ScopedChannelAccount> {
    const key = `${this.sellerId}:${channel}`;
    const encrypted = encryptCredentials(JSON.stringify(rawCredentials));
    const now = new Date();
    const existing = globalMemoryStore.accounts.get(key);

    const account = {
      id: existing ? existing.id : crypto.randomUUID(),
      sellerId: this.sellerId,
      channel,
      encryptedCredentials: encrypted,
      status: 'CONNECTED',
      connectedAt: existing ? existing.connectedAt : now,
      updatedAt: now,
    };
    globalMemoryStore.accounts.set(key, account);
    saveStoreToDisk();

    return {
      id: account.id,
      sellerId: account.sellerId,
      channel: account.channel,
      status: account.status,
      connectedAt: account.connectedAt,
      updatedAt: account.updatedAt,
    };
  }

  async disconnectChannel(channel: ChannelType): Promise<boolean> {
    const key = `${this.sellerId}:${channel}`;
    const acc = globalMemoryStore.accounts.get(key);
    if (acc) {
      acc.status = 'DISCONNECTED';
      acc.updatedAt = new Date();
      saveStoreToDisk();
      return true;
    }
    return false;
  }

  async getDecryptedCredentials(channel: ChannelType): Promise<Record<string, unknown> | null> {
    const key = `${this.sellerId}:${channel}`;
    const acc = globalMemoryStore.accounts.get(key);
    if (!acc || acc.status !== 'CONNECTED') return null;

    try {
      const dec = decryptCredentials(acc.encryptedCredentials);
      return JSON.parse(dec);
    } catch {
      return null;
    }
  }

  async getListingsForProduct(productId: string): Promise<ScopedListing[]> {
    const prod = globalMemoryStore.products.get(productId);
    if (!prod || prod.sellerId !== this.sellerId) return [];

    const list: ScopedListing[] = [];
    for (const listing of globalMemoryStore.listings.values()) {
      if (listing.productId === productId) {
        list.push({ ...listing });
      }
    }
    return list;
  }

  async getAllListings(): Promise<(ScopedListing & { product: ScopedProduct })[]> {
    if (globalMemoryStore.listings.size === 0) {
      loadStoreFromDisk();
    }

    const list: (ScopedListing & { product: ScopedProduct })[] = [];
    for (const listing of globalMemoryStore.listings.values()) {
      const prod = globalMemoryStore.products.get(listing.productId);
      if (prod && prod.sellerId === this.sellerId) {
        const fullProd = await this.getProductById(prod.id);
        if (fullProd) {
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
    const listing = globalMemoryStore.listings.get(listingId);
    if (!listing) return null;
    const prod = globalMemoryStore.products.get(listing.productId);
    if (!prod || prod.sellerId !== this.sellerId) {
      throw new TenantAccessDeniedError('این لیست متعلق به حساب شما نیست.');
    }
    return { ...listing };
  }

  async upsertListing(
    productId: string,
    channel: ChannelType,
    data: {
      channelListingId?: string;
      status: ListingStatus;
      lastSyncedAt?: Date | null;
      lastError?: string | null;
      rejectionReason?: string | null;
      expiresAt?: Date | null;
    }
  ): Promise<ScopedListing> {
    await this.getProductById(productId); // verifies product ownership
    const key = `${productId}:${channel}`;
    const existing = globalMemoryStore.listings.get(key);
    const now = new Date();

    const listing: ScopedListing = {
      id: existing ? existing.id : crypto.randomUUID(),
      productId,
      channel,
      channelListingId: data.channelListingId ?? existing?.channelListingId ?? null,
      status: data.status,
      lastSyncedAt: data.lastSyncedAt !== undefined ? data.lastSyncedAt : (existing?.lastSyncedAt ?? null),
      lastError: data.lastError !== undefined ? data.lastError : (existing?.lastError ?? null),
      rejectionReason: data.rejectionReason !== undefined ? data.rejectionReason : (existing?.rejectionReason ?? null),
      expiresAt: data.expiresAt !== undefined ? data.expiresAt : (existing?.expiresAt ?? null),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    globalMemoryStore.listings.set(key, listing);
    globalMemoryStore.listings.set(listing.id, listing);
    saveStoreToDisk();
    return listing;
  }

  async createSyncJob(
    listingId: string,
    type: SyncJobType,
    payload: Record<string, unknown>,
    idempotencyKey: string
  ): Promise<ScopedSyncJob> {
    await this.getListingById(listingId); // verifies ownership

    // Check idempotency
    for (const job of globalMemoryStore.jobs.values()) {
      if (job.idempotencyKey === idempotencyKey) {
        return { ...job };
      }
    }

    const id = crypto.randomUUID();
    const now = new Date();
    const jobRecord: ScopedSyncJob = {
      id,
      listingId,
      type,
      payload: JSON.stringify(payload),
      attempts: 0,
      status: SyncJobStatus.PENDING,
      idempotencyKey,
      result: null,
      createdAt: now,
      updatedAt: now,
    };

    globalMemoryStore.jobs.set(id, jobRecord);
    saveStoreToDisk();
    return jobRecord;
  }

  async getSyncJobs(listingId: string): Promise<ScopedSyncJob[]> {
    await this.getListingById(listingId); // verifies ownership
    const list: ScopedSyncJob[] = [];
    for (const job of globalMemoryStore.jobs.values()) {
      if (job.listingId === listingId) {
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
    listingId: string,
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
}
