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

export class TenantAccessDeniedError extends Error {
  constructor(message: string = 'دسترسی غیرمجاز: منبع متعلق به این سازمان نیست.') {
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

export interface ScopedProductAttribute {
  id?: string;
  name: string;
  value: string;
}

export interface CreateProductInput {
  sku?: string;
  title: string;
  description: string;
  basePrice: number;
  originalPrice?: number | null;
  inventoryQuantity?: number;
  categoryId: string;
  status?: ProductStatus;
  attributes?: ScopedProductAttribute[];
  images: ScopedProductImage[];
}

export interface UpdateProductInput {
  sku?: string;
  title?: string;
  description?: string;
  basePrice?: number;
  originalPrice?: number | null;
  inventoryQuantity?: number;
  categoryId?: string;
  status?: ProductStatus;
  attributes?: ScopedProductAttribute[];
  images?: ScopedProductImage[];
}

export interface ProductQueryParams {
  search?: string;
  categoryId?: string;
  status?: ProductStatus;
  stockFilter?: 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  sortBy?: 'createdAt' | 'price' | 'inventory' | 'title';
  sortDir?: 'asc' | 'desc';
}

export interface ScopedProduct {
  id: string;
  sellerId: string;
  organizationId: string;
  sku: string;
  title: string;
  description: string;
  basePrice: number;
  originalPrice: number | null;
  inventoryQuantity: number;
  categoryId: string;
  status: ProductStatus;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  images: ScopedProductImage[];
  attributes: ScopedProductAttribute[];
  listings?: ScopedListing[];
}

export interface ScopedListing {
  id: string;
  productId: string;
  channel: ChannelType;
  channelListingId: string | null;
  status: ListingStatus;
  externalPrice?: number | null;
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
  organizationId: string;
  channel: ChannelType;
  status: string;
  lastSyncedAt?: Date | null;
  lastError?: string | null;
  connectedAt: Date;
  updatedAt: Date;
}

export interface ScopedSyncJob {
  id: string;
  organizationId: string;
  listingId: string | null;
  provider: ChannelType;
  type: SyncJobType;
  payload: string;
  attempts: number;
  maxRetries: number;
  status: SyncJobStatus;
  idempotencyKey: string;
  errorMessage: string | null;
  result: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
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

export interface ScopedOrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  sku: string;
  title: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface ScopedCustomer {
  id: string;
  organizationId: string;
  name: string;
  phone: string;
  email: string | null;
  city: string;
  address: string;
}

export interface ScopedOrder {
  id: string;
  organizationId: string;
  customerId: string;
  orderNumber: string;
  sourceProvider: ChannelType;
  externalOrderId: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  shippingMethod: string;
  trackingCode: string | null;
  shippingAddress: string;
  notes: string | null;
  orderedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  customer?: ScopedCustomer;
  items: ScopedOrderItem[];
}

export interface CreateOrderInput {
  sourceProvider: ChannelType;
  externalOrderId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerCity?: string;
  shippingAddress: string;
  shippingMethod?: string;
  paymentStatus?: PaymentStatus;
  status?: OrderStatus;
  notes?: string | null;
  items: {
    productId?: string | null;
    sku: string;
    title: string;
    quantity: number;
    unitPrice: number;
  }[];
}

export interface OrderQueryParams {
  search?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  sourceProvider?: ChannelType;
}

export interface ScopedActivityLog {
  id: string;
  organizationId: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  resource: string;
  resourceId: string | null;
  result: 'SUCCESS' | 'FAILURE';
  ipAddress: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

export interface ScopedImportJob {
  id: string;
  organizationId: string;
  userId: string;
  filename: string;
  format: string;
  status: ImportJobStatus;
  totalRows: number;
  validRows: number;
  importedRows: number;
  failedRows: number;
  errors: { row: number; sku?: string; message: string }[];
  createdAt: Date;
  completedAt: Date | null;
}

export interface ScopedAIGeneration {
  id: string;
  organizationId: string;
  userId: string;
  productId: string | null;
  providerMode: 'DEMO' | 'LIVE';
  taskType: string;
  promptInput: Record<string, unknown>;
  generatedOutput: Record<string, unknown>;
  status: AIContentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScopedOrganization {
  id: string;
  name: string;
  slug: string;
  plan: string;
  syncIntervalMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScopedOrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: RoleName;
  user: {
    id: string;
    email: string;
    name: string;
  };
  createdAt: Date;
}

export interface IScopedDAL {
  readonly sellerId: string;
  readonly organizationId: string;

  // Organization & Members
  getOrganization(): Promise<ScopedOrganization | null>;
  updateOrganization(data: { name?: string; syncIntervalMinutes?: number }): Promise<ScopedOrganization>;
  getMembers(): Promise<ScopedOrganizationMember[]>;
  addMember(input: {
    email: string;
    name: string;
    role: RoleName;
    passwordHash?: string;
  }): Promise<ScopedOrganizationMember>;
  updateMemberRole(memberId: string, role: RoleName): Promise<ScopedOrganizationMember>;
  removeMember(memberId: string): Promise<boolean>;

  // Products
  getProducts(params?: ProductQueryParams): Promise<ScopedProduct[]>;
  getProductById(id: string): Promise<ScopedProduct | null>;
  getProductBySku(sku: string): Promise<ScopedProduct | null>;
  createProduct(data: CreateProductInput): Promise<ScopedProduct>;
  updateProduct(id: string, data: UpdateProductInput): Promise<ScopedProduct>;
  deleteProduct(id: string): Promise<boolean>;
  bulkUpdateProductStatus(ids: string[], status: ProductStatus): Promise<number>;
  bulkDeleteProducts(ids: string[]): Promise<number>;

  // Channel Accounts / Marketplace Connections
  getChannelAccounts(): Promise<ScopedChannelAccount[]>;
  connectChannel(channel: ChannelType, rawCredentials: Record<string, unknown>): Promise<ScopedChannelAccount>;
  disconnectChannel(channel: ChannelType): Promise<boolean>;
  updateChannelStatus(
    channel: ChannelType,
    data: { status?: string; lastSyncedAt?: Date | null; lastError?: string | null }
  ): Promise<void>;
  getDecryptedCredentials(channel: ChannelType): Promise<Record<string, unknown> | null>;

  // Channel Listings / Product Mappings
  getAllListings(): Promise<(ScopedListing & { product: ScopedProduct })[]>;
  getListingsForProduct(productId: string): Promise<ScopedListing[]>;
  getListingById(listingId: string): Promise<ScopedListing | null>;
  upsertListing(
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
  ): Promise<ScopedListing>;

  // Sync Jobs & Logs
  createSyncJob(
    listingId: string | null,
    type: SyncJobType,
    payload: Record<string, unknown>,
    idempotencyKey: string,
    providerOverride?: ChannelType
  ): Promise<ScopedSyncJob>;
  getAllSyncJobs(params?: { provider?: ChannelType; status?: SyncJobStatus }): Promise<ScopedSyncJob[]>;
  getSyncJobById(jobId: string): Promise<ScopedSyncJob | null>;
  updateSyncJob(
    jobId: string,
    data: Partial<Pick<ScopedSyncJob, 'status' | 'attempts' | 'errorMessage' | 'result' | 'startedAt' | 'completedAt'>>
  ): Promise<ScopedSyncJob | null>;
  cancelSyncJob(jobId: string): Promise<ScopedSyncJob | null>;
  getSyncJobs(listingId: string): Promise<ScopedSyncJob[]>;
  getSyncLogs(listingId: string): Promise<ScopedSyncLog[]>;
  addSyncLog(
    listingId: string | null,
    level: LogLevel,
    message: string,
    meta?: Record<string, unknown>,
    jobId?: string
  ): Promise<ScopedSyncLog>;

  // Orders
  getOrders(params?: OrderQueryParams): Promise<ScopedOrder[]>;
  getOrderById(id: string): Promise<ScopedOrder | null>;
  createOrder(input: CreateOrderInput): Promise<ScopedOrder>;
  updateOrderStatus(
    id: string,
    data: { status: OrderStatus; trackingCode?: string; notes?: string }
  ): Promise<ScopedOrder>;

  // Activity Logs
  addActivityLog(input: {
    actorId?: string | null;
    actorEmail?: string | null;
    action: string;
    resource: string;
    resourceId?: string | null;
    result?: 'SUCCESS' | 'FAILURE';
    ipAddress?: string | null;
    metadata?: Record<string, unknown> | null;
  }): Promise<ScopedActivityLog>;
  getActivityLogs(params?: {
    action?: string;
    resource?: string;
    result?: string;
    limit?: number;
  }): Promise<ScopedActivityLog[]>;

  // Import Jobs
  createImportJob(input: {
    userId: string;
    filename: string;
    format: string;
    status: ImportJobStatus;
    totalRows: number;
    validRows: number;
    importedRows: number;
    failedRows: number;
    errors: { row: number; sku?: string; message: string }[];
  }): Promise<ScopedImportJob>;
  getImportJobs(): Promise<ScopedImportJob[]>;

  // AI Content Generations
  createAIGeneration(input: {
    userId: string;
    productId?: string | null;
    providerMode: 'DEMO' | 'LIVE';
    taskType: string;
    promptInput: Record<string, unknown>;
    generatedOutput: Record<string, unknown>;
  }): Promise<ScopedAIGeneration>;
  getAIGenerations(productId?: string): Promise<ScopedAIGeneration[]>;
  updateAIGenerationStatus(
    id: string,
    status: AIContentStatus,
    generatedOutput?: Record<string, unknown>
  ): Promise<ScopedAIGeneration | null>;
}
