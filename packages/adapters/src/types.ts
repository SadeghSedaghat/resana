import { ChannelType, ListingStatusEnum, OrderStatusEnum, PaymentStatusEnum } from '@resana/shared';
import { StructuredProviderError } from './errors';

export interface AuthResult {
  success: boolean;
  token?: string;
  refreshToken?: string;
  expiresIn?: number;
  errorMessage?: string;
}

export interface ConnectionStatusResult {
  provider: ChannelType;
  connected: boolean;
  isSimulated: boolean;
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  lastCheckedAt: Date;
  details?: string;
}

export interface ImageInput {
  key: string;
  url: string;
  order?: number;
  isPrimary?: boolean;
}

export interface ProductPayload {
  id?: string;
  sku?: string;
  title: string;
  description: string;
  basePrice: number; // In Toman
  inventoryQuantity?: number;
  categoryId: string;
  images: ImageInput[];
  metadata?: Record<string, unknown>;
}

export interface NormalizedMarketplaceProduct {
  externalId: string;
  sku: string;
  title: string;
  description: string;
  priceToman: number;
  channelPrice: number;
  currency: 'RIAL' | 'TOMAN';
  inventoryQuantity: number;
  status: ListingStatusEnum;
  images: string[];
  updatedAt: Date;
}

export interface NormalizedMarketplaceOrder {
  externalOrderId: string;
  sourceProvider: ChannelType;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  shippingAddress: string;
  status: OrderStatusEnum;
  paymentStatus: PaymentStatusEnum;
  totalAmount: number;
  orderedAt: Date;
  items: {
    sku: string;
    title: string;
    quantity: number;
    unitPrice: number;
  }[];
}

export interface ListingResult {
  success: boolean;
  channelListingId?: string;
  status: ListingStatusEnum;
  channelPrice?: number;
  currency?: 'RIAL' | 'TOMAN';
  rejectionReason?: string;
  errorMessage?: string;
  structuredError?: StructuredProviderError;
  expiresAt?: Date;
  rawResponse?: Record<string, unknown>;
}

export interface ValidationRuleViolation {
  field: string;
  messageFa: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationRuleViolation[];
}

export interface SyncBatchResult {
  provider: ChannelType;
  syncedProducts: number;
  fetchedOrders: number;
  errors: StructuredProviderError[];
  completedAt: Date;
}

/**
 * Provider-independent Marketplace Integration Interface (Adapter Pattern).
 * All concrete adapters (BasalamMockProvider, DivarMockProvider, DigikalaMockProvider, ManualProvider)
 * and future real production adapters implement this unified contract.
 */
export interface MarketplaceProvider {
  readonly channel: ChannelType;
  readonly isSimulated: boolean;

  connect(account: Record<string, unknown>): Promise<AuthResult>;
  disconnect(): Promise<{ success: boolean }>;
  getConnectionStatus(): Promise<ConnectionStatusResult>;
  fetchProducts(): Promise<NormalizedMarketplaceProduct[]>;
  createProduct(product: ProductPayload): Promise<ListingResult>;
  updateProduct(externalId: string, changes: Partial<ProductPayload>): Promise<ListingResult>;
  deleteProduct(externalId: string): Promise<{ success: boolean; error?: StructuredProviderError }>;
  fetchOrders(): Promise<NormalizedMarketplaceOrder[]>;
  updateInventory(externalId: string, quantity: number): Promise<ListingResult>;
  synchronize(products?: ProductPayload[]): Promise<SyncBatchResult>;
}

/**
 * Backwards-compatible ChannelAdapter interface extending MarketplaceProvider
 */
export interface ChannelAdapter extends MarketplaceProvider {
  authenticate(account: Record<string, unknown>): Promise<AuthResult>;
  refreshToken(account: Record<string, unknown>): Promise<void>;
  createListing(product: ProductPayload): Promise<ListingResult>;
  updateListing(channelListingId: string, changes: Partial<ProductPayload>): Promise<ListingResult>;
  updatePrice(channelListingId: string, priceToman: number): Promise<ListingResult>;
  uploadImages(images: ImageInput[]): Promise<string[]>;
  getListingStatus(channelListingId: string): Promise<ListingStatusEnum>;
  validate(product: ProductPayload): ValidationResult;
}
