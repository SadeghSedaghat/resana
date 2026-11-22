import { ChannelType, ListingStatusEnum } from '@resana/shared';

export interface AuthResult {
  success: boolean;
  token?: string;
  expiresIn?: number;
  errorMessage?: string;
}

export interface ImageInput {
  key: string;
  url: string;
  order?: number;
  isPrimary?: boolean;
}

export interface ProductPayload {
  id?: string;
  title: string;
  description: string;
  basePrice: number; // In Toman
  categoryId: string;
  images: ImageInput[];
  metadata?: Record<string, unknown>;
}

export interface ListingResult {
  success: boolean;
  channelListingId?: string;
  status: ListingStatusEnum;
  channelPrice?: number;
  currency?: 'RIAL' | 'TOMAN';
  rejectionReason?: string;
  errorMessage?: string;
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

export interface ChannelListingStatusResult {
  status: ListingStatusEnum;
  channelListingId: string;
  rejectionReason?: string;
  lastCheckedAt: Date;
}

export interface ChannelAdapter {
  readonly channel: ChannelType;
  readonly isSimulated: boolean;

  authenticate(account: Record<string, unknown>): Promise<AuthResult>;
  refreshToken(account: Record<string, unknown>): Promise<void>;
  createListing(product: ProductPayload): Promise<ListingResult>;
  updateListing(channelListingId: string, changes: Partial<ProductPayload>): Promise<ListingResult>;
  updatePrice(channelListingId: string, priceToman: number): Promise<ListingResult>;
  uploadImages(images: ImageInput[]): Promise<string[]>;
  getListingStatus(channelListingId: string): Promise<ListingStatusEnum>;
  validate(product: ProductPayload): ValidationResult;
}
