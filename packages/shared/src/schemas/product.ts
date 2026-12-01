import { z } from 'zod';
import { sanitizeText } from '../utils/sanitizer';

export const productStatusEnum = z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED', 'OUT_OF_STOCK']);
export type ProductStatusEnum = z.infer<typeof productStatusEnum>;

export const PRODUCT_STATUS_META: Record<
  ProductStatusEnum,
  { labelFa: string; badgeClass: string }
> = {
  DRAFT: { labelFa: 'پیش‌نویس', badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30' },
  ACTIVE: { labelFa: 'فعال', badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  ARCHIVED: { labelFa: 'بایگانی‌شده', badgeClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
  OUT_OF_STOCK: { labelFa: 'ناموجود', badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
};

export const productAttributeSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'نام ویژگی الزامی است').max(80).trim(),
  value: z.string().min(1, 'مقدار ویژگی الزامی است').max(200).trim(),
});

export const productImageSchema = z.object({
  id: z.string().optional(),
  key: z.string().min(1, 'کلید تصویر نامعتبر است'),
  url: z
    .string({ required_error: 'آدرس اینترنتی تصویر الزامی است' })
    .min(1, 'آدرس اینترنتی تصویر الزامی است')
    .refine(
      (val) =>
        val.startsWith('http://') ||
        val.startsWith('https://') ||
        val.startsWith('/') ||
        val.startsWith('data:'),
      { message: 'آدرس اینترنتی تصویر نامعتبر است' }
    ),
  order: z.number().int().default(0),
  isPrimary: z.boolean().default(false),
});

export const productSchema = z.object({
  sku: z
    .string()
    .min(2, 'کد SKU باید حداقل ۲ کاراکتر باشد')
    .max(64, 'کد SKU نمی‌تواند بیش از ۶۴ کاراکتر باشد')
    .regex(/^[A-Za-z0-9_-]+$/, 'کد SKU فقط می‌تواند شامل حروف انگلیسی، اعداد، - و _ باشد')
    .optional(),
  title: z
    .string({ required_error: 'عنوان محصول الزامی است' })
    .min(3, 'عنوان محصول باید حداقل ۳ کاراکتر باشد')
    .max(200, 'عنوان محصول نمی‌تواند بیش از ۲۰۰ کاراکتر باشد')
    .trim(),
  description: z
    .string({ required_error: 'توضیحات محصول الزامی است' })
    .min(10, 'توضیحات محصول باید حداقل ۱۰ کاراکتر باشد')
    .max(3000, 'توضیحات محصول نمی‌تواند بیش از ۳۰۰۰ کاراکتر باشد')
    .transform((val) => sanitizeText(val)),
  basePrice: z.coerce
    .number({ required_error: 'قیمت پایه (تومان) الزامی است' })
    .int('قیمت باید یک عدد صحیح باشد')
    .positive('قیمت باید بزرگتر از صفر باشد')
    .max(10_000_000_000, 'قیمت نمی‌تواند بیش از ۱۰ میلیارد تومان باشد'),
  originalPrice: z.coerce
    .number()
    .int('قیمت قبل از تخفیف باید عدد صحیح باشد')
    .positive('قیمت قبل از تخفیف باید بزرگتر از صفر باشد')
    .max(10_000_000_000)
    .nullable()
    .optional(),
  inventoryQuantity: z.coerce
    .number()
    .int('موجودی باید عدد صحیح باشد')
    .min(0, 'موجودی نمی‌تواند منفی باشد')
    .max(1_000_000)
    .default(10),
  categoryId: z.string({ required_error: 'دسته‌بندی الزامی است' }).min(1, 'دسته‌بندی الزامی است'),
  status: productStatusEnum.default('ACTIVE'),
  attributes: z.array(productAttributeSchema).max(30).default([]),
  images: z
    .array(productImageSchema)
    .min(1, 'حداقل یک تصویر برای محصول الزامی است')
    .max(10, 'حداکثر ۱۰ تصویر برای هر محصول مجاز است'),
});

export const updateProductSchema = productSchema.partial();

export const updatePriceSchema = z.object({
  price: z.coerce
    .number({ required_error: 'قیمت الزامی است' })
    .int('قیمت باید عدد صحیح باشد')
    .positive('قیمت باید بزرگتر از صفر باشد'),
});

export const bulkProductActionSchema = z.object({
  productIds: z.array(z.string().min(1)).min(1, 'حداقل یک محصول باید انتخاب شود').max(100),
  action: z.enum(['DELETE', 'SET_STATUS', 'SYNC']),
  status: productStatusEnum.optional(),
  channels: z.array(z.enum(['DIGIKALA', 'BASALAM', 'DIVAR', 'MANUAL'])).optional(),
});

export const productImportRowSchema = z.object({
  sku: z
    .string({ required_error: 'کد SKU الزامی است' })
    .min(2, 'کد SKU باید حداقل ۲ کاراکتر باشد')
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, 'کد SKU نامعتبر است'),
  title: z
    .string({ required_error: 'عنوان محصول الزامی است' })
    .min(3, 'عنوان باید حداقل ۳ کاراکتر باشد')
    .max(200)
    .trim(),
  description: z
    .string()
    .min(10, 'توضیحات باید حداقل ۱۰ کاراکتر باشد')
    .max(3000)
    .transform((v) => sanitizeText(v)),
  basePrice: z.coerce
    .number()
    .int('قیمت باید عدد صحیح باشد')
    .positive('قیمت باید مثبت باشد')
    .max(10_000_000_000),
  originalPrice: z.coerce
    .number()
    .int()
    .positive()
    .nullable()
    .optional(),
  inventoryQuantity: z.coerce.number().int().min(0, 'موجودی نمی‌تواند منفی باشد').default(0),
  categoryId: z.string().min(1).default('cat-digital'),
  status: productStatusEnum.default('ACTIVE'),
  imageUrl: z.string().optional(),
});

export type ProductInput = z.infer<typeof productSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductImageInput = z.infer<typeof productImageSchema>;
export type ProductAttributeInput = z.infer<typeof productAttributeSchema>;
export type ProductImportRowInput = z.infer<typeof productImportRowSchema>;
