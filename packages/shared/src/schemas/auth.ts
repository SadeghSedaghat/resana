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
    .string({ required_error: 'نام فروشگاه یا سازمان الزامی است' })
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

export const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: 'ایمیل الزامی است' })
    .email('فرمت آدرس ایمیل نامعتبر است')
    .toLowerCase()
    .trim(),
});

export const resetPasswordSchema = z.object({
  token: z.string({ required_error: 'توکن بازیابی الزامی است' }).min(16, 'توکن بازیابی نامعتبر است'),
  password: z
    .string({ required_error: 'رمز عبور جدید الزامی است' })
    .min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد')
    .regex(/[A-Z]/, 'رمز عبور باید شامل حداقل یک حرف بزرگ انگلیسی باشد')
    .regex(/[a-z]/, 'رمز عبور باید شامل حداقل یک حرف کوچک انگلیسی باشد')
    .regex(/[0-9]/, 'رمز عبور باید شامل حداقل یک رقم باشد'),
});

export const switchOrgSchema = z.object({
  organizationId: z.string().min(1, 'شناسه سازمان الزامی است'),
});

export const createOrgSchema = z.object({
  name: z.string().min(2, 'نام سازمان باید حداقل ۲ کاراکتر باشد').max(60).trim(),
});

export const roleEnum = z.enum(['OWNER', 'ADMIN', 'OPERATOR', 'VIEWER']);

export const addMemberSchema = z.object({
  email: z.string().email('فرمت ایمیل نامعتبر است').toLowerCase().trim(),
  name: z.string().min(2, 'نام عضو الزامی است').max(50).trim(),
  role: roleEnum.default('OPERATOR'),
  password: z.string().min(8).optional(),
});

export const updateMemberRoleSchema = z.object({
  role: roleEnum,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
