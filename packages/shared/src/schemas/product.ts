import { z } from 'zod';
import { sanitizeText } from '../utils/sanitizer';

export const productImageSchema = z.object({
  id: z.string().optional(),
  key: z.string().min(1, 'کلید تصویر نامعتبر است'),
  url: z
    .string({ required_error: 'آدرس اینترنتی تصویر الزامی است' })
    .min(1, 'آدرس اینترنتی تصویر الزامی است')
    .refine(
      (val) => val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/') || val.startsWith('data:'),
      { message: 'آدرس اینترنتی تصویر نامعتبر است' }
    ),
  order: z.number().int().default(0),
  isPrimary: z.boolean().default(false),
});

export const productSchema = z.object({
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
  categoryId: z.string({ required_error: 'دسته‌بندی الزامی است' }).min(1, 'دسته‌بندی الزامی است'),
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

export type ProductInput = z.infer<typeof productSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductImageInput = z.infer<typeof productImageSchema>;
