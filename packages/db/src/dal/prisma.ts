import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import {
  IScopedDAL,
  ScopedProduct,
  ScopedListing,
  ScopedChannelAccount,
  ScopedSyncJob,
  ScopedSyncLog,
  ScopedOrder,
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
import { encryptCredentials, decryptCredentials, multiplyMoney, sumMoney } from '@resana/shared';

function mapProduct(p: any): ScopedProduct {
  return {
    id: p.id,
    sellerId: p.organizationId,
    organizationId: p.organizationId,
    sku: p.sku,
    title: p.title,
    description: p.description,
    basePrice: Number(p.price),
    originalPrice: p.originalPrice !== null && p.originalPrice !== undefined ? Number(p.originalPrice) : null,
    inventoryQuantity: p.inventoryQuantity,
    categoryId: p.categoryId,
    status: p.status,
    deletedAt: p.deletedAt,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    images: p.images || [],
    attributes: p.attributes || [],
    listings: (p.mappings || []).map(mapListing),
  };
}

function mapListing(m: any): ScopedListing {
  return {
    id: m.id,
    productId: m.productId,
    channel: m.provider,
    channelListingId: m.externalId,
    status: m.status,
    externalPrice: m.externalPrice !== null && m.externalPrice !== undefined ? Number(m.externalPrice) : null,
    lastSyncedAt: m.lastSyncedAt,
    lastError: m.lastError,
    rejectionReason: m.rejectionReason,
    expiresAt: m.expiresAt,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

export class PrismaScopedDAL implements IScopedDAL {
  public readonly organizationId: string;

  constructor(
    public readonly sellerId: string,
    private readonly prisma: PrismaClient
  ) {
    if (!sellerId) {
      throw new Error('organizationId / sellerId is required to instantiate ScopedDAL');
    }
    this.organizationId = sellerId;
  }

  async getOrganization(): Promise<ScopedOrganization | null> {
    const org = await this.prisma.organization.findFirst({
      where: { id: this.organizationId, deletedAt: null },
    });
    return org as unknown as ScopedOrganization | null;
  }

  async updateOrganization(data: { name?: string; syncIntervalMinutes?: number }): Promise<ScopedOrganization> {
    const updated = await this.prisma.organization.update({
      where: { id: this.organizationId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.syncIntervalMinutes !== undefined ? { syncIntervalMinutes: data.syncIntervalMinutes } : {}),
      },
    });
    return updated as unknown as ScopedOrganization;
  }

  async getMembers(): Promise<ScopedOrganizationMember[]> {
    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId: this.organizationId },
      include: { user: { select: { id: true, email: true, name: true } }, role: true },
    });
    return members.map((m) => ({
      id: m.id,
      userId: m.userId,
      organizationId: m.organizationId,
      role: m.role.name,
      user: m.user,
      createdAt: m.createdAt,
    }));
  }

  async addMember(input: {
    email: string;
    name: string;
    role: RoleName;
    passwordHash?: string;
  }): Promise<ScopedOrganizationMember> {
    const roleRecord = await this.prisma.role.upsert({
      where: { name: input.role },
      update: {},
      create: { name: input.role },
    });
    const email = input.email.toLowerCase().trim();
    const user = await this.prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: input.name,
        passwordHash: input.passwordHash || 'pending-reset',
      },
    });
    const member = await this.prisma.organizationMember.upsert({
      where: { userId_organizationId: { userId: user.id, organizationId: this.organizationId } },
      update: { roleId: roleRecord.id },
      create: { userId: user.id, organizationId: this.organizationId, roleId: roleRecord.id },
      include: { user: { select: { id: true, email: true, name: true } }, role: true },
    });
    return {
      id: member.id,
      userId: member.userId,
      organizationId: member.organizationId,
      role: member.role.name,
      user: member.user,
      createdAt: member.createdAt,
    };
  }

  async updateMemberRole(memberId: string, role: RoleName): Promise<ScopedOrganizationMember> {
    const existing = await this.prisma.organizationMember.findUnique({ where: { id: memberId } });
    if (!existing || existing.organizationId !== this.organizationId) {
      throw new TenantAccessDeniedError();
    }
    const roleRecord = await this.prisma.role.upsert({
      where: { name: role },
      update: {},
      create: { name: role },
    });
    const updated = await this.prisma.organizationMember.update({
      where: { id: memberId },
      data: { roleId: roleRecord.id },
      include: { user: { select: { id: true, email: true, name: true } }, role: true },
    });
    return {
      id: updated.id,
      userId: updated.userId,
      organizationId: updated.organizationId,
      role: updated.role.name,
      user: updated.user,
      createdAt: updated.createdAt,
    };
  }

  async removeMember(memberId: string): Promise<boolean> {
    const existing = await this.prisma.organizationMember.findUnique({ where: { id: memberId } });
    if (!existing) return false;
    if (existing.organizationId !== this.organizationId) {
      throw new TenantAccessDeniedError();
    }
    await this.prisma.organizationMember.delete({ where: { id: memberId } });
    return true;
  }

  async getProducts(params?: ProductQueryParams): Promise<ScopedProduct[]> {
    const where: any = {
      organizationId: this.organizationId,
      deletedAt: null,
    };
    if (params?.status) where.status = params.status;
    if (params?.categoryId) where.categoryId = params.categoryId;
    if (params?.stockFilter === 'OUT_OF_STOCK') where.inventoryQuantity = 0;
    if (params?.stockFilter === 'LOW_STOCK') where.inventoryQuantity = { gt: 0, lte: 5 };
    if (params?.stockFilter === 'IN_STOCK') where.inventoryQuantity = { gt: 0 };
    if (params?.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { sku: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: any = {};
    if (params?.sortBy === 'price') orderBy.price = params.sortDir || 'desc';
    else if (params?.sortBy === 'inventory') orderBy.inventoryQuantity = params.sortDir || 'desc';
    else if (params?.sortBy === 'title') orderBy.title = params.sortDir || 'asc';
    else orderBy.createdAt = params?.sortDir || 'desc';

    const products = await this.prisma.product.findMany({
      where,
      include: {
        images: { orderBy: { order: 'asc' } },
        attributes: true,
        mappings: true,
      },
      orderBy,
    });

    return products.map(mapProduct);
  }

  async getProductById(id: string): Promise<ScopedProduct | null> {
    const product = await this.prisma.product.findFirst({
      where: { id, organizationId: this.organizationId, deletedAt: null },
      include: {
        images: { orderBy: { order: 'asc' } },
        attributes: true,
        mappings: true,
      },
    });

    if (!product) {
      const existsElsewhere = await this.prisma.product.findUnique({
        where: { id },
        select: { id: true, organizationId: true },
      });
      if (existsElsewhere && existsElsewhere.organizationId !== this.organizationId) {
        throw new TenantAccessDeniedError('این محصول متعلق به سازمان شما نیست.');
      }
      return null;
    }

    return mapProduct(product);
  }

  async getProductBySku(sku: string): Promise<ScopedProduct | null> {
    const product = await this.prisma.product.findFirst({
      where: { organizationId: this.organizationId, sku, deletedAt: null },
      include: { images: true, attributes: true, mappings: true },
    });
    return product ? mapProduct(product) : null;
  }

  async createProduct(data: CreateProductInput): Promise<ScopedProduct> {
    const sku = data.sku?.trim() || `RSN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const inventoryQuantity = data.inventoryQuantity ?? 10;
    const status =
      data.status || (inventoryQuantity === 0 ? ProductStatus.OUT_OF_STOCK : ProductStatus.ACTIVE);

    const product = await this.prisma.product.create({
      data: {
        organizationId: this.organizationId,
        sku,
        title: data.title,
        description: data.description,
        price: data.basePrice,
        originalPrice: data.originalPrice ?? null,
        inventoryQuantity,
        categoryId: data.categoryId,
        status,
        images: {
          create: data.images.map((img, idx) => ({
            key: img.key,
            url: img.url,
            order: img.order ?? idx,
            isPrimary: img.isPrimary ?? idx === 0,
          })),
        },
        attributes: {
          create: (data.attributes || []).map((a) => ({
            name: a.name,
            value: a.value,
          })),
        },
      },
      include: {
        images: { orderBy: { order: 'asc' } },
        attributes: true,
        mappings: true,
      },
    });

    return mapProduct(product);
  }

  async updateProduct(id: string, data: UpdateProductInput): Promise<ScopedProduct> {
    await this.getProductById(id);

    const updateData: any = { updatedAt: new Date() };
    if (data.sku !== undefined) updateData.sku = data.sku;
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.basePrice !== undefined) updateData.price = data.basePrice;
    if (data.originalPrice !== undefined) updateData.originalPrice = data.originalPrice;
    if (data.inventoryQuantity !== undefined) updateData.inventoryQuantity = data.inventoryQuantity;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
    if (data.status !== undefined) updateData.status = data.status;

    if (data.images) {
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

    if (data.attributes) {
      await this.prisma.productAttribute.deleteMany({ where: { productId: id } });
      updateData.attributes = {
        create: data.attributes.map((a) => ({ name: a.name, value: a.value })),
      };
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        images: { orderBy: { order: 'asc' } },
        attributes: true,
        mappings: true,
      },
    });

    return mapProduct(updated);
  }

  async deleteProduct(id: string): Promise<boolean> {
    await this.getProductById(id);
    await this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return true;
  }

  async bulkUpdateProductStatus(ids: string[], status: ProductStatus): Promise<number> {
    const res = await this.prisma.product.updateMany({
      where: { id: { in: ids }, organizationId: this.organizationId, deletedAt: null },
      data: { status },
    });
    return res.count;
  }

  async bulkDeleteProducts(ids: string[]): Promise<number> {
    const res = await this.prisma.product.updateMany({
      where: { id: { in: ids }, organizationId: this.organizationId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    return res.count;
  }

  async getChannelAccounts(): Promise<ScopedChannelAccount[]> {
    const accounts = await this.prisma.marketplaceConnection.findMany({
      where: { organizationId: this.organizationId },
    });
    return accounts.map((a) => ({
      id: a.id,
      sellerId: a.organizationId,
      organizationId: a.organizationId,
      channel: a.provider,
      status: a.status,
      lastSyncedAt: a.lastSyncedAt,
      lastError: a.lastError,
      connectedAt: a.connectedAt,
      updatedAt: a.updatedAt,
    }));
  }

  async connectChannel(
    channel: ChannelType,
    rawCredentials: Record<string, unknown>
  ): Promise<ScopedChannelAccount> {
    const encrypted = encryptCredentials(JSON.stringify(rawCredentials));
    const account = await this.prisma.marketplaceConnection.upsert({
      where: {
        organizationId_provider: { organizationId: this.organizationId, provider: channel },
      },
      create: {
        organizationId: this.organizationId,
        provider: channel,
        encryptedCredentials: encrypted,
        status: 'CONNECTED',
      },
      update: {
        encryptedCredentials: encrypted,
        status: 'CONNECTED',
        lastError: null,
        updatedAt: new Date(),
      },
    });
    return {
      id: account.id,
      sellerId: account.organizationId,
      organizationId: account.organizationId,
      channel: account.provider,
      status: account.status,
      lastSyncedAt: account.lastSyncedAt,
      lastError: account.lastError,
      connectedAt: account.connectedAt,
      updatedAt: account.updatedAt,
    };
  }

  async disconnectChannel(channel: ChannelType): Promise<boolean> {
    const account = await this.prisma.marketplaceConnection.findUnique({
      where: {
        organizationId_provider: { organizationId: this.organizationId, provider: channel },
      },
    });
    if (!account) return false;
    await this.prisma.marketplaceConnection.update({
      where: { id: account.id },
      data: { status: 'DISCONNECTED', updatedAt: new Date() },
    });
    return true;
  }

  async updateChannelStatus(
    channel: ChannelType,
    data: { status?: string; lastSyncedAt?: Date | null; lastError?: string | null }
  ): Promise<void> {
    await this.prisma.marketplaceConnection.updateMany({
      where: { organizationId: this.organizationId, provider: channel },
      data: {
        ...(data.status ? { status: data.status as any } : {}),
        ...(data.lastSyncedAt !== undefined ? { lastSyncedAt: data.lastSyncedAt } : {}),
        ...(data.lastError !== undefined ? { lastError: data.lastError } : {}),
      },
    });
  }

  async getDecryptedCredentials(channel: ChannelType): Promise<Record<string, unknown> | null> {
    const account = await this.prisma.marketplaceConnection.findUnique({
      where: {
        organizationId_provider: { organizationId: this.organizationId, provider: channel },
      },
    });
    if (!account || account.status !== 'CONNECTED') return null;
    try {
      return JSON.parse(decryptCredentials(account.encryptedCredentials));
    } catch {
      return null;
    }
  }

  async getListingsForProduct(productId: string): Promise<ScopedListing[]> {
    await this.getProductById(productId);
    const mappings = await this.prisma.marketplaceProductMapping.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
    return mappings.map(mapListing);
  }

  async getAllListings(): Promise<(ScopedListing & { product: ScopedProduct })[]> {
    const mappings = await this.prisma.marketplaceProductMapping.findMany({
      where: { product: { organizationId: this.organizationId, deletedAt: null } },
      include: {
        product: { include: { images: { orderBy: { order: 'asc' } }, attributes: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return mappings.map((m) => ({
      ...mapListing(m),
      product: mapProduct(m.product),
    }));
  }

  async getListingById(listingId: string): Promise<ScopedListing | null> {
    const mapping = await this.prisma.marketplaceProductMapping.findUnique({
      where: { id: listingId },
      include: { product: true },
    });
    if (!mapping) return null;
    if (mapping.product.organizationId !== this.organizationId) {
      throw new TenantAccessDeniedError('این لیست متعلق به سازمان شما نیست.');
    }
    return mapListing(mapping);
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
    await this.getProductById(productId);
    const mapping = await this.prisma.marketplaceProductMapping.upsert({
      where: { productId_provider: { productId, provider: channel } },
      create: {
        productId,
        provider: channel,
        externalId: data.channelListingId,
        status: data.status,
        externalPrice: data.externalPrice ?? null,
        lastSyncedAt: data.lastSyncedAt,
        lastError: data.lastError,
        rejectionReason: data.rejectionReason,
        expiresAt: data.expiresAt,
      },
      update: {
        ...(data.channelListingId ? { externalId: data.channelListingId } : {}),
        status: data.status,
        ...(data.externalPrice !== undefined ? { externalPrice: data.externalPrice } : {}),
        lastSyncedAt: data.lastSyncedAt,
        lastError: data.lastError,
        rejectionReason: data.rejectionReason,
        expiresAt: data.expiresAt,
      },
    });
    return mapListing(mapping);
  }

  async createSyncJob(
    listingId: string | null,
    type: SyncJobType,
    payload: Record<string, unknown>,
    idempotencyKey: string,
    providerOverride?: ChannelType
  ): Promise<ScopedSyncJob> {
    let provider: ChannelType = providerOverride || ChannelType.MANUAL;
    if (listingId) {
      const listing = await this.getListingById(listingId);
      if (listing) provider = listing.channel;
    }

    const existing = await this.prisma.syncJob.findUnique({ where: { idempotencyKey } });
    if (existing) {
      if (existing.organizationId !== this.organizationId) throw new TenantAccessDeniedError();
      return {
        ...existing,
        listingId: existing.mappingId,
        type: existing.operation,
        attempts: existing.retryCount,
      };
    }

    const job = await this.prisma.syncJob.create({
      data: {
        organizationId: this.organizationId,
        mappingId: listingId,
        provider,
        operation: type,
        payload: JSON.stringify(payload),
        idempotencyKey,
      },
    });
    return { ...job, listingId: job.mappingId, type: job.operation, attempts: job.retryCount };
  }

  async getAllSyncJobs(params?: { provider?: ChannelType; status?: SyncJobStatus }): Promise<ScopedSyncJob[]> {
    const jobs = await this.prisma.syncJob.findMany({
      where: {
        organizationId: this.organizationId,
        ...(params?.provider ? { provider: params.provider } : {}),
        ...(params?.status ? { status: params.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return jobs.map((j) => ({ ...j, listingId: j.mappingId, type: j.operation, attempts: j.retryCount }));
  }

  async getSyncJobById(jobId: string): Promise<ScopedSyncJob | null> {
    const job = await this.prisma.syncJob.findUnique({ where: { id: jobId } });
    if (!job) return null;
    if (job.organizationId !== this.organizationId) throw new TenantAccessDeniedError();
    return { ...job, listingId: job.mappingId, type: job.operation, attempts: job.retryCount };
  }

  async updateSyncJob(
    jobId: string,
    data: Partial<Pick<ScopedSyncJob, 'status' | 'attempts' | 'errorMessage' | 'result' | 'startedAt' | 'completedAt'>>
  ): Promise<ScopedSyncJob | null> {
    await this.getSyncJobById(jobId);
    const updated = await this.prisma.syncJob.update({
      where: { id: jobId },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.attempts !== undefined ? { retryCount: data.attempts } : {}),
        ...(data.errorMessage !== undefined ? { errorMessage: data.errorMessage } : {}),
        ...(data.result !== undefined ? { result: data.result } : {}),
        ...(data.startedAt !== undefined ? { startedAt: data.startedAt } : {}),
        ...(data.completedAt !== undefined ? { completedAt: data.completedAt } : {}),
      },
    });
    return { ...updated, listingId: updated.mappingId, type: updated.operation, attempts: updated.retryCount };
  }

  async cancelSyncJob(jobId: string): Promise<ScopedSyncJob | null> {
    const existing = await this.getSyncJobById(jobId);
    if (!existing) return null;
    return this.updateSyncJob(jobId, { status: SyncJobStatus.CANCELLED, completedAt: new Date() });
  }

  async getSyncJobs(listingId: string): Promise<ScopedSyncJob[]> {
    await this.getListingById(listingId);
    const jobs = await this.prisma.syncJob.findMany({
      where: { mappingId: listingId, organizationId: this.organizationId },
      orderBy: { createdAt: 'desc' },
    });
    return jobs.map((j) => ({ ...j, listingId: j.mappingId, type: j.operation, attempts: j.retryCount }));
  }

  async getSyncLogs(listingId: string): Promise<ScopedSyncLog[]> {
    await this.getListingById(listingId);
    const logs = await this.prisma.syncLog.findMany({
      where: { mappingId: listingId },
      orderBy: { createdAt: 'desc' },
    });
    return logs.map((l) => ({ ...l, jobId: l.syncJobId, listingId: l.mappingId }));
  }

  async addSyncLog(
    listingId: string | null,
    level: LogLevel,
    message: string,
    meta?: Record<string, unknown>,
    jobId?: string
  ): Promise<ScopedSyncLog> {
    const log = await this.prisma.syncLog.create({
      data: {
        mappingId: listingId,
        syncJobId: jobId,
        level,
        message,
        meta: meta ? JSON.stringify(meta) : null,
      },
    });
    return { ...log, jobId: log.syncJobId, listingId: log.mappingId };
  }

  async getOrders(params?: OrderQueryParams): Promise<ScopedOrder[]> {
    const where: any = { organizationId: this.organizationId };
    if (params?.status) where.status = params.status;
    if (params?.paymentStatus) where.paymentStatus = params.paymentStatus;
    if (params?.sourceProvider) where.sourceProvider = params.sourceProvider;
    if (params?.search) {
      where.OR = [
        { orderNumber: { contains: params.search, mode: 'insensitive' } },
        { customer: { name: { contains: params.search, mode: 'insensitive' } } },
        { customer: { phone: { contains: params.search } } },
      ];
    }

    const orders = await this.prisma.order.findMany({
      where,
      include: { customer: true, items: true },
      orderBy: { orderedAt: 'desc' },
    });
    return orders.map((o) => ({
      ...o,
      totalAmount: Number(o.totalAmount),
      items: o.items.map((it) => ({
        ...it,
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    })) as unknown as ScopedOrder[];
  }

  async getOrderById(id: string): Promise<ScopedOrder | null> {
    const o = await this.prisma.order.findUnique({
      where: { id },
      include: { customer: true, items: true },
    });
    if (!o) return null;
    if (o.organizationId !== this.organizationId) {
      throw new TenantAccessDeniedError('این سفارش متعلق به سازمان شما نیست.');
    }
    return {
      ...o,
      totalAmount: Number(o.totalAmount),
      items: o.items.map((it) => ({
        ...it,
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    } as unknown as ScopedOrder;
  }

  async createOrder(input: CreateOrderInput): Promise<ScopedOrder> {
    const customer = await this.prisma.customer.create({
      data: {
        organizationId: this.organizationId,
        name: input.customerName,
        phone: input.customerPhone,
        email: input.customerEmail ?? null,
        city: input.customerCity || 'تهران',
        address: input.shippingAddress,
      },
    });
    const computedItems = input.items.map((it) => ({
      productId: it.productId ?? null,
      sku: it.sku,
      title: it.title,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      totalPrice: multiplyMoney(it.unitPrice, it.quantity),
    }));
    const totalAmount = sumMoney(computedItems.map((i) => i.totalPrice));
    const orderNumber = `RSN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = await this.prisma.order.create({
      data: {
        organizationId: this.organizationId,
        customerId: customer.id,
        orderNumber,
        sourceProvider: input.sourceProvider,
        externalOrderId: input.externalOrderId ?? null,
        status: input.status || OrderStatus.PENDING,
        paymentStatus: input.paymentStatus || PaymentStatus.PAID,
        totalAmount,
        shippingMethod: input.shippingMethod || 'پست پیشتاز',
        shippingAddress: input.shippingAddress,
        notes: input.notes ?? null,
        items: { create: computedItems },
      },
      include: { customer: true, items: true },
    });
    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      items: order.items.map((it) => ({
        ...it,
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    } as unknown as ScopedOrder;
  }

  async updateOrderStatus(
    id: string,
    data: { status: OrderStatus; trackingCode?: string; notes?: string }
  ): Promise<ScopedOrder> {
    await this.getOrderById(id);
    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        status: data.status,
        ...(data.trackingCode !== undefined ? { trackingCode: data.trackingCode } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
      },
      include: { customer: true, items: true },
    });
    return {
      ...updated,
      totalAmount: Number(updated.totalAmount),
      items: updated.items.map((it) => ({
        ...it,
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
      })),
    } as unknown as ScopedOrder;
  }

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
    const log = await this.prisma.activityLog.create({
      data: {
        organizationId: this.organizationId,
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail ?? null,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId ?? null,
        result: input.result || 'SUCCESS',
        ipAddress: input.ipAddress ?? null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
    });
    return {
      ...log,
      result: (log.result as 'SUCCESS' | 'FAILURE') || 'SUCCESS',
      metadata: log.metadata ? JSON.parse(log.metadata) : null,
    };
  }

  async getActivityLogs(params?: {
    action?: string;
    resource?: string;
    result?: string;
    limit?: number;
  }): Promise<ScopedActivityLog[]> {
    const logs = await this.prisma.activityLog.findMany({
      where: {
        organizationId: this.organizationId,
        ...(params?.action ? { action: params.action } : {}),
        ...(params?.resource ? { resource: params.resource } : {}),
        ...(params?.result ? { result: params.result } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: params?.limit || 100,
    });
    return logs.map((l) => ({
      ...l,
      result: (l.result as 'SUCCESS' | 'FAILURE') || 'SUCCESS',
      metadata: l.metadata ? JSON.parse(l.metadata) : null,
    }));
  }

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
    const job = await this.prisma.importJob.create({
      data: {
        organizationId: this.organizationId,
        userId: input.userId,
        filename: input.filename,
        format: input.format,
        status: input.status,
        totalRows: input.totalRows,
        validRows: input.validRows,
        importedRows: input.importedRows,
        failedRows: input.failedRows,
        errorsJson: JSON.stringify(input.errors),
        completedAt: new Date(),
      },
    });
    return {
      ...job,
      errors: job.errorsJson ? JSON.parse(job.errorsJson) : [],
    };
  }

  async getImportJobs(): Promise<ScopedImportJob[]> {
    const jobs = await this.prisma.importJob.findMany({
      where: { organizationId: this.organizationId },
      orderBy: { createdAt: 'desc' },
    });
    return jobs.map((j) => ({ ...j, errors: j.errorsJson ? JSON.parse(j.errorsJson) : [] }));
  }

  async createAIGeneration(input: {
    userId: string;
    productId?: string | null;
    providerMode: 'DEMO' | 'LIVE';
    taskType: string;
    promptInput: Record<string, unknown>;
    generatedOutput: Record<string, unknown>;
  }): Promise<ScopedAIGeneration> {
    const g = await this.prisma.aIContentGeneration.create({
      data: {
        organizationId: this.organizationId,
        userId: input.userId,
        productId: input.productId ?? null,
        providerMode: input.providerMode,
        taskType: input.taskType,
        promptInput: JSON.stringify(input.promptInput),
        generatedOutputJson: JSON.stringify(input.generatedOutput),
      },
    });
    return {
      id: g.id,
      organizationId: g.organizationId,
      userId: g.userId,
      productId: g.productId,
      providerMode: g.providerMode as 'DEMO' | 'LIVE',
      taskType: g.taskType,
      promptInput: JSON.parse(g.promptInput),
      generatedOutput: JSON.parse(g.generatedOutputJson),
      status: g.status,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
    };
  }

  async getAIGenerations(productId?: string): Promise<ScopedAIGeneration[]> {
    const list = await this.prisma.aIContentGeneration.findMany({
      where: {
        organizationId: this.organizationId,
        ...(productId ? { productId } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return list.map((g) => ({
      id: g.id,
      organizationId: g.organizationId,
      userId: g.userId,
      productId: g.productId,
      providerMode: g.providerMode as 'DEMO' | 'LIVE',
      taskType: g.taskType,
      promptInput: JSON.parse(g.promptInput),
      generatedOutput: JSON.parse(g.generatedOutputJson),
      status: g.status,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
    }));
  }

  async updateAIGenerationStatus(
    id: string,
    status: AIContentStatus,
    generatedOutput?: Record<string, unknown>
  ): Promise<ScopedAIGeneration | null> {
    const existing = await this.prisma.aIContentGeneration.findUnique({ where: { id } });
    if (!existing) return null;
    if (existing.organizationId !== this.organizationId) throw new TenantAccessDeniedError();
    const g = await this.prisma.aIContentGeneration.update({
      where: { id },
      data: {
        status,
        ...(generatedOutput ? { generatedOutputJson: JSON.stringify(generatedOutput) } : {}),
      },
    });
    return {
      id: g.id,
      organizationId: g.organizationId,
      userId: g.userId,
      productId: g.productId,
      providerMode: g.providerMode as 'DEMO' | 'LIVE',
      taskType: g.taskType,
      promptInput: JSON.parse(g.promptInput),
      generatedOutput: JSON.parse(g.generatedOutputJson),
      status: g.status,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
    };
  }
}
