import { z } from 'zod';

export const channelEnum = z.enum(['DIGIKALA', 'BASALAM', 'DIVAR', 'MANUAL']);
export type ChannelEnum = z.infer<typeof channelEnum>;

export const listingStatusEnum = z.enum([
  'DRAFT',
  'QUEUED',
  'SYNCING',
  'PENDING_REVIEW',
  'LIVE',
  'REJECTED',
  'FAILED',
]);
export type ListingStatusEnum = z.infer<typeof listingStatusEnum>;

export const syncJobTypeEnum = z.enum([
  'CREATE',
  'UPDATE',
  'PRICE',
  'INVENTORY',
  'DELETE',
  'FULL_SYNC',
  'FETCH_ORDERS',
]);
export type SyncJobTypeEnum = z.infer<typeof syncJobTypeEnum>;

export const syncJobStatusEnum = z.enum([
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
]);
export type SyncJobStatusEnum = z.infer<typeof syncJobStatusEnum>;

export const connectChannelSchema = z.object({
  channel: channelEnum,
  apiKey: z.string().min(3, 'کلید احراز هویت الزامی است').optional(),
  apiSecret: z.string().optional(),
  storeIdentifier: z.string().optional(),
});

export type ConnectChannelInput = z.infer<typeof connectChannelSchema>;

export const publishRequestSchema = z.object({
  channels: z.array(channelEnum).min(1, 'حداقل یک کانال فروش باید انتخاب شود'),
});

export type PublishRequestInput = z.infer<typeof publishRequestSchema>;
