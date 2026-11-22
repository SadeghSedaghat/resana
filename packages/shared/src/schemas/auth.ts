import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'ایمیل الزامی است' })
    .email('فرمت آدرس ایمیل نامعتبر است')
    .toLowerCase()
    .trim(),
  password: z
    .string({ required_error: 'رمز عبور الزامی است' })
    .min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
});

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'نام الزامی است' })
    .min(2, 'نام باید حداقل ۲ کاراکتر باشد')
    .max(50, 'نام نمی‌تواند بیش از ۵۰ کاراکتر باشد')
    .trim(),
  storeName: z
    .string({ required_error: 'نام فروشگاه الزامی است' })
    .min(2, 'نام فروشگاه باید حداقل ۲ کاراکتر باشد')
    .max(60, 'نام فروشگاه نمی‌تواند بیش از ۶۰ کاراکتر باشد')
    .trim(),
  email: z
    .string({ required_error: 'ایمیل الزامی است' })
    .email('فرمت آدرس ایمیل نامعتبر است')
    .toLowerCase()
    .trim(),
  password: z
    .string({ required_error: 'رمز عبور الزامی است' })
    .min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد')
    .regex(/[A-Z]/, 'رمز عبور باید شامل حداقل یک حرف بزرگ انگلیسی باشد')
    .regex(/[a-z]/, 'رمز عبور باید شامل حداقل یک حرف کوچک انگلیسی باشد')
    .regex(/[0-9]/, 'رمز عبور باید شامل حداقل یک رقم باشد'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
