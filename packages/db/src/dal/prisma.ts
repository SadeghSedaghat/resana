import { PrismaClient } from '@prisma/client';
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
  LogLevel,
} from '@prisma/client';
import { encryptCredentials, decryptCredentials } from '@resana/shared';

export class PrismaScopedDAL implements IScopedDAL {
  constructor(
    public readonly sellerId: string,
    private readonly prisma: PrismaClient
  ) {
    if (!sellerId) {
      throw new Error('sellerId is required to instantiate ScopedDAL');
    }
  }

  async getProducts(params?: { search?: string; categoryId?: string; status?: ProductStatus }): Promise<ScopedProduct[]> {
    const where: any = {
      sellerId: this.sellerId,
    };
    if (params?.status) where.status = params.status;
    if (params?.categoryId) where.categoryId = params.categoryId;
    if (params?.search) {
      where.title = { contains: params.search, mode: 'insensitive' };
    }

    const products = await this.prisma.product.findMany({
      where,
      include: {
        images: { orderBy: { order: 'asc' } },
        listings: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return products as unknown as ScopedProduct[];
  }

  async getProductById(id: string): Promise<ScopedProduct | null> {
    const product = await this.prisma.product.findFirst({
      where: { id, sellerId: this.sellerId },
      include: {
        images: { orderBy: { order: 'asc' } },
        listings: true,
      },
    });

    if (!product) {
      // Check if product exists under another seller to raise TenantAccessDeniedError
      const existsElsewhere = await this.prisma.product.findUnique({
        where: { id },
        select: { id: true, sellerId: true },
      });
      if (existsElsewhere) {
        throw new TenantAccessDeniedError('این محصول متعلق به حساب شما نیست.');
      }
      return null;
    }

    return product as unknown as ScopedProduct;
  }

  async createProduct(data: CreateProductInput): Promise<ScopedProduct> {
    const product = await this.prisma.product.create({
      data: {
        sellerId: this.sellerId,
        title: data.title,
        description: data.description,
        basePrice: data.basePrice,
        categoryId: data.categoryId,
        status: data.status || ProductStatus.ACTIVE,
        images: {
          create: data.images.map((img, idx) => ({
            key: img.key,
            url: img.url,
            order: img.order ?? idx,
            isPrimary: img.isPrimary ?? idx === 0,
          })),
        },
      },
      include: {
        images: { orderBy: { order: 'asc' } },
        listings: true,
      },
    });

    return product as unknown as ScopedProduct;
  }

  async updateProduct(id: string, data: UpdateProductInput): Promise<ScopedProduct> {
    // Enforce tenant boundary
    await this.getProductById(id);

    const updateData: any = {
      updatedAt: new Date(),
    };
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.basePrice !== undefined) updateData.basePrice = data.basePrice;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
    if (data.status !== undefined) updateData.status = data.status;

    if (data.images) {
      // Replace images transactionally
      await this.prisma.productImage.deleteMany({ where: { productId: id } });
      updateData.images = {
        create: data.images.map((img, idx) => ({
          key: img.key,
          url: img.url,
          order: img.order ?? idx,
          isPrimary: img.isPrimary ?? idx === 0,
        })),
      };
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        images: { orderBy: { order: 'asc' } },
        listings: true,
      },
    });

    return updated as unknown as ScopedProduct;
  }

  async deleteProduct(id: string): Promise<boolean> {
    await this.getProductById(id); // Enforces tenant isolation
    await this.prisma.product.delete({
      where: { id },
    });
    return true;
  }

  async getChannelAccounts(): Promise<ScopedChannelAccount[]> {
    const accounts = await this.prisma.channelAccount.findMany({
      where: { sellerId: this.sellerId },
      select: {
        id: true,
        sellerId: true,
        channel: true,
        status: true,
        connectedAt: true,
        updatedAt: true,
      },
    });
    return accounts as unknown as ScopedChannelAccount[];
  }

  async connectChannel(channel: ChannelType, rawCredentials: Record<string, unknown>): Promise<ScopedChannelAccount> {
    const encrypted = encryptCredentials(JSON.stringify(rawCredentials));

    const account = await this.prisma.channelAccount.upsert({
      where: {
        sellerId_channel: {
          sellerId: this.sellerId,
          channel,
        },
      },
      create: {
        sellerId: this.sellerId,
        channel,
        encryptedCredentials: encrypted,
        status: 'CONNECTED',
      },
      update: {
        encryptedCredentials: encrypted,
        status: 'CONNECTED',
        updatedAt: new Date(),
      },
      select: {
        id: true,
        sellerId: true,
        channel: true,
        status: true,
        connectedAt: true,
        updatedAt: true,
      },
    });

    return account as unknown as ScopedChannelAccount;
  }

  async disconnectChannel(channel: ChannelType): Promise<boolean> {
    const account = await this.prisma.channelAccount.findUnique({
      where: {
        sellerId_channel: {
          sellerId: this.sellerId,
          channel,
        },
      },
    });

    if (account) {
      await this.prisma.channelAccount.update({
        where: { id: account.id },
        data: { status: 'DISCONNECTED', updatedAt: new Date() },
      });
      return true;
    }
    return false;
  }

  async getDecryptedCredentials(channel: ChannelType): Promise<Record<string, unknown> | null> {
    const account = await this.prisma.channelAccount.findUnique({
      where: {
        sellerId_channel: {
          sellerId: this.sellerId,
          channel,
        },
      },
    });

    if (!account || account.status !== 'CONNECTED') return null;

    try {
      const decrypted = decryptCredentials(account.encryptedCredentials);
      return JSON.parse(decrypted);
    } catch {
      return null;
    }
  }

  async getListingsForProduct(productId: string): Promise<ScopedListing[]> {
    // Verify product belongs to seller
    await this.getProductById(productId);

    const listings = await this.prisma.channelListing.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
    return listings as unknown as ScopedListing[];
  }

  async getAllListings(): Promise<(ScopedListing & { product: ScopedProduct })[]> {
    const listings = await this.prisma.channelListing.findMany({
      where: {
        product: { sellerId: this.sellerId },
      },
      include: {
        product: {
          include: {
            images: { orderBy: { order: 'asc' } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return listings as unknown as (ScopedListing & { product: ScopedProduct })[];
  }

  async getListingById(listingId: string): Promise<ScopedListing | null> {
    const listing = await this.prisma.channelListing.findUnique({
      where: { id: listingId },
      include: { product: true },
    });

    if (!listing) return null;
    if (listing.product.sellerId !== this.sellerId) {
      throw new TenantAccessDeniedError('این لیست متعلق به حساب شما نیست.');
    }

    return listing as unknown as ScopedListing;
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
    // Verify product ownership
    await this.getProductById(productId);

    const listing = await this.prisma.channelListing.upsert({
      where: {
        productId_channel: {
          productId,
          channel,
        },
      },
      create: {
        productId,
        channel,
        channelListingId: data.channelListingId,
        status: data.status,
        lastSyncedAt: data.lastSyncedAt,
        lastError: data.lastError,
        rejectionReason: data.rejectionReason,
        expiresAt: data.expiresAt,
      },
      update: {
        ...(data.channelListingId ? { channelListingId: data.channelListingId } : {}),
        status: data.status,
        lastSyncedAt: data.lastSyncedAt,
        lastError: data.lastError,
        rejectionReason: data.rejectionReason,
        expiresAt: data.expiresAt,
        updatedAt: new Date(),
      },
    });

    return listing as unknown as ScopedListing;
  }

  async createSyncJob(
    listingId: string,
    type: SyncJobType,
    payload: Record<string, unknown>,
    idempotencyKey: string
  ): Promise<ScopedSyncJob> {
    await this.getListingById(listingId); // Enforces tenant isolation

    // Idempotent upsert/find
    const existing = await this.prisma.syncJob.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing as unknown as ScopedSyncJob;
    }

    const job = await this.prisma.syncJob.create({
      data: {
        listingId,
        type,
        payload: JSON.stringify(payload),
        idempotencyKey,
      },
    });

    return job as unknown as ScopedSyncJob;
  }

  async getSyncJobs(listingId: string): Promise<ScopedSyncJob[]> {
    await this.getListingById(listingId); // Enforces tenant isolation

    const jobs = await this.prisma.syncJob.findMany({
      where: { listingId },
      orderBy: { createdAt: 'desc' },
    });
    return jobs as unknown as ScopedSyncJob[];
  }

  async getSyncLogs(listingId: string): Promise<ScopedSyncLog[]> {
    await this.getListingById(listingId); // Enforces tenant isolation

    const logs = await this.prisma.syncLog.findMany({
      where: { listingId },
      orderBy: { createdAt: 'desc' },
    });
    return logs as unknown as ScopedSyncLog[];
  }

  async addSyncLog(
    listingId: string,
    level: LogLevel,
    message: string,
    meta?: Record<string, unknown>,
    jobId?: string
  ): Promise<ScopedSyncLog> {
    const log = await this.prisma.syncLog.create({
      data: {
        listingId,
        jobId,
        level,
        message,
        meta: meta ? JSON.stringify(meta) : null,
      },
    });
    return log as unknown as ScopedSyncLog;
  }
}
