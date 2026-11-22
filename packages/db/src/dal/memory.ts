import crypto from 'crypto';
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
import { encryptCredentials, decryptCredentials } from '@resana/shared';

// Shared in-memory data store across sessions/instances
interface MemoryStore {
  sellers: Map<string, any>;
  products: Map<string, any>;
  images: Map<string, any[]>;
  accounts: Map<string, any>; // key: `${sellerId}:${channel}`
  listings: Map<string, any>; // key: `${productId}:${channel}`
  jobs: Map<string, any>;
  logs: any[];
}

export const globalMemoryStore: MemoryStore = {
  sellers: new Map(),
  products: new Map(),
  images: new Map(),
  accounts: new Map(),
  listings: new Map(),
  jobs: new Map(),
  logs: [],
};

export class MemoryScopedDAL implements IScopedDAL {
  constructor(public readonly sellerId: string) {
    if (!sellerId) {
      throw new Error('sellerId is required to instantiate ScopedDAL');
    }
  }

  async getProducts(params?: { search?: string; categoryId?: string; status?: ProductStatus }): Promise<ScopedProduct[]> {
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

    return this.getProductById(id) as Promise<ScopedProduct>;
  }

  async deleteProduct(id: string): Promise<boolean> {
    await this.getProductById(id); // validates ownership
    globalMemoryStore.products.delete(id);
    globalMemoryStore.images.delete(id);
    return true;
  }

  async getChannelAccounts(): Promise<ScopedChannelAccount[]> {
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
    globalMemoryStore.listings.set(listing.id, listing); // index by id too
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
    return log;
  }
}
