import { z } from 'zod';
import { channelEnum } from './channel';

export const aiTaskTypeEnum = z.enum([
  'GENERATE_TITLE',
  'GENERATE_DESCRIPTION',
  'IMPROVE_DESCRIPTION',
  'SUGGEST_KEYWORDS',
  'GENERATE_ATTRIBUTES',
  'AUDIT_MISSING_INFO',
  'OPTIMIZE_MARKETPLACE',
]);

export type AITaskTypeEnum = z.infer<typeof aiTaskTypeEnum>;

export const aiGenerateRequestSchema = z.object({
  productId: z.string().optional(),
  title: z.string().min(2, 'عنوان محصول برای تولید محتوا الزامی است').max(200),
  description: z.string().max(3000).optional(),
  categoryId: z.string().default('cat-digital'),
  basePrice: z.coerce.number().int().nonnegative().optional(),
  attributes: z.array(z.object({ name: z.string(), value: z.string() })).optional(),
  taskType: aiTaskTypeEnum.default('GENERATE_DESCRIPTION'),
  targetChannel: channelEnum.optional(),
  tone: z.enum(['PROFESSIONAL', 'FRIENDLY', 'PERSUASIVE', 'TECHNICAL']).default('PROFESSIONAL'),
});

export const aiOptimizeProductSchema = z.object({
  productId: z.string().min(1, 'شناسه محصول الزامی است'),
  targetChannel: channelEnum.optional(),
  tone: z.enum(['PROFESSIONAL', 'FRIENDLY', 'PERSUASIVE', 'TECHNICAL']).default('PROFESSIONAL'),
});

export const aiDecisionSchema = z.object({
  decision: z.enum(['ACCEPTED', 'REJECTED', 'EDITED']),
  editedTitle: z.string().min(3).max(200).optional(),
  editedDescription: z.string().min(10).max(3000).optional(),
  editedAttributes: z.array(z.object({ name: z.string(), value: z.string() })).optional(),
  applyToProduct: z.boolean().default(true),
});

export type AIGenerateRequestInput = z.infer<typeof aiGenerateRequestSchema>;
export type AIOptimizeProductInput = z.infer<typeof aiOptimizeProductSchema>;
export type AIDecisionInput = z.infer<typeof aiDecisionSchema>;
