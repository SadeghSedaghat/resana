import {
  ChannelType,
  ProductStatus,
  ListingStatus,
  SyncJobType,
  SyncJobStatus,
  LogLevel,
} from '@prisma/client';

export class TenantAccessDeniedError extends Error {
  constructor(message: string = 'دسترسی غیرمجاز: منبع متعلق به این فروشنده نیست.') {
    super(message);
    this.name = 'TenantAccessDeniedError';
  }
}

export interface ScopedProductImage {
  id?: string;
  key: string;
  url: string;
  order: number;
  isPrimary: boolean;
}

export interface CreateProductInput {
  title: string;
  description: string;
  basePrice: number;
  categoryId: string;
  status?: ProductStatus;
  images: ScopedProductImage[];
}

export interface UpdateProductInput {
  title?: string;
  description?: string;
  basePrice?: number;
  categoryId?: string;
  status?: ProductStatus;
  images?: ScopedProductImage[];
}

export interface ScopedProduct {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  basePrice: number;
  categoryId: string;
  status: ProductStatus;
  createdAt: Date;
  updatedAt: Date;
  images: ScopedProductImage[];
  listings?: ScopedListing[];
}

export interface ScopedListing {
  id: string;
  productId: string;
  channel: ChannelType;
  channelListingId: string | null;
  status: ListingStatus;
  lastSyncedAt: Date | null;
  lastError: string | null;
  rejectionReason: string | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScopedChannelAccount {
  id: string;
  sellerId: string;
  channel: ChannelType;
  status: string;
  connectedAt: Date;
  updatedAt: Date;
}

export interface ScopedSyncJob {
  id: string;
  listingId: string;
  type: SyncJobType;
  payload: string;
  attempts: number;
  status: SyncJobStatus;
  idempotencyKey: string;
  result: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScopedSyncLog {
  id: string;
  jobId: string | null;
  listingId: string | null;
  level: LogLevel;
  message: string;
  meta: string | null;
  createdAt: Date;
}

export interface IScopedDAL {
  readonly sellerId: string;

  // Products
  getProducts(params?: { search?: string; categoryId?: string; status?: ProductStatus }): Promise<ScopedProduct[]>;
  getProductById(id: string): Promise<ScopedProduct | null>;
  createProduct(data: CreateProductInput): Promise<ScopedProduct>;
  updateProduct(id: string, data: UpdateProductInput): Promise<ScopedProduct>;
  deleteProduct(id: string): Promise<boolean>;

  // Channel Accounts
  getChannelAccounts(): Promise<ScopedChannelAccount[]>;
  connectChannel(channel: ChannelType, rawCredentials: Record<string, unknown>): Promise<ScopedChannelAccount>;
  disconnectChannel(channel: ChannelType): Promise<boolean>;
  getDecryptedCredentials(channel: ChannelType): Promise<Record<string, unknown> | null>;

  // Channel Listings
  getAllListings(): Promise<(ScopedListing & { product: ScopedProduct })[]>;
  getListingsForProduct(productId: string): Promise<ScopedListing[]>;
  getListingById(listingId: string): Promise<ScopedListing | null>;
  upsertListing(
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
  ): Promise<ScopedListing>;

  // Sync Jobs & Logs
  createSyncJob(
    listingId: string,
    type: SyncJobType,
    payload: Record<string, unknown>,
    idempotencyKey: string
  ): Promise<ScopedSyncJob>;
  getSyncJobs(listingId: string): Promise<ScopedSyncJob[]>;
  getSyncLogs(listingId: string): Promise<ScopedSyncLog[]>;
  addSyncLog(
    listingId: string,
    level: LogLevel,
    message: string,
    meta?: Record<string, unknown>,
    jobId?: string
  ): Promise<ScopedSyncLog>;
}
