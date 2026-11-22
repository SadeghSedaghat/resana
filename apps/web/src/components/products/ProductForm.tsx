'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CATEGORIES, FORBIDDEN_WORDS, formatToman, toPersianDigits } from '@resana/shared';
import { ImageUploader, UploadedImage } from './ImageUploader';
import { useToast } from '@/components/ui/Toast';
import { AlertCircle, AlertTriangle, Check, Loader2, Save, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface ProductFormProps {
  initialData?: {
    id?: string;
    title: string;
    description: string;
    basePrice: number;
    categoryId: string;
    images: UploadedImage[];
  };
  isEdit?: boolean;
}

export function ProductForm({ initialData, isEdit = false }: ProductFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [basePrice, setBasePrice] = useState<number>(initialData?.basePrice || 0);
  const [categoryId, setCategoryId] = useState(initialData?.categoryId || CATEGORIES[0].id);
  const [images, setImages] = useState<UploadedImage[]>(initialData?.images || []);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Real-time channel rules checks
  const channelWarnings: string[] = [];
  if (title.length > 70) {
    channelWarnings.push(`طول عنوان (${title.length} کاراکتر) از سقف مجاز دیوار (۷۰ کاراکتر) بیشتر است.`);
  }
  if (title.length > 100) {
    channelWarnings.push(`طول عنوان (${title.length} کاراکتر) از سقف مجاز دیجی‌کالا (۱۰۰ کاراکتر) بیشتر است.`);
  }
  if (images.length > 0 && images.length < 3) {
    channelWarnings.push(`دیجی‌کالا برای تایید نیاز به حداقل ۳ تصویر دارد (تعداد فعلی: ${images.length}).`);
  }
  if (images.length > 5) {
    channelWarnings.push(`دیوار حداکثر ۵ تصویر را می‌پذیرد (تعداد فعلی: ${images.length}).`);
  }
  for (const word of FORBIDDEN_WORDS) {
    if (title.includes(word) || description.includes(word)) {
      channelWarnings.push(`عبارت «${word}» جزو کلمات ممنوعه است و باعث رد در دیجی‌کالا خواهد شد.`);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    const errors: Record<string, string> = {};
    if (!title.trim() || title.trim().length < 3) {
      errors.title = 'عنوان محصول باید حداقل ۳ کاراکتر باشد.';
    }
    if (!description.trim() || description.trim().length < 10) {
      errors.description = 'توضیحات محصول باید حداقل ۱۰ کاراکتر باشد.';
    }
    if (!basePrice || basePrice <= 0) {
      errors.basePrice = 'قیمت پایه (تومان) باید بزرگتر از صفر باشد.';
    }
    if (images.length === 0) {
      errors.images = 'حداقل ۱ تصویر برای محصول الزامی است.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      showToast('error', 'لطفاً خطاهای فرم را برطرف فرمایید.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        basePrice: Number(basePrice),
        categoryId,
        images,
      };

      const url = isEdit && initialData?.id ? `/api/products/${initialData.id}` : '/api/products';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        const errorDetail = data.details && Array.isArray(data.details) ? data.details.join(' | ') : '';
        const fullMessage = errorDetail ? `${data.error || 'خطای اعتبارسنجی'}: ${errorDetail}` : (data.error || 'خطا در ثبت اطلاعات محصول');
        throw new Error(fullMessage);
      }

      showToast('success', isEdit ? 'تغییرات محصول ذخیره و همگام‌سازی شد.' : 'محصول جدید با موفقیت ثبت شد.');
      router.push('/products');
      router.refresh();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در ثبت اطلاعات');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl mx-auto">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            {isEdit ? 'ویرایش مشخصات محصول' : 'ثبت محصول جدید در '}
            <span className="text-primary font-bold">رسانا</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            مشخصات را یک‌بار وارد کنید؛ رسانا آن را به فرمت هر ۳ مارکت‌پلیس تبدیل می‌کند.
          </p>
        </div>
        <Link
          href="/products"
          className="flex items-center gap-1.5 text-xs text-foreground font-semibold px-4 py-2.5 rounded-xl border border-foreground hover:bg-foreground/5 transition-colors shadow-xs"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به لیست</span>
        </Link>
      </div>

      {/* Warnings & Channel Hints */}
      {channelWarnings.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>نکات اعتبارسنجی کانال‌های فروش:</span>
          </div>
          <ul className="text-xs space-y-1 list-disc list-inside ps-2 opacity-90">
            {channelWarnings.map((warn, i) => (
              <li key={i}>{warn}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Details Card */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
        <h2 className="text-sm font-bold text-foreground border-b border-border pb-3">اطلاعات پایه کالا</h2>

        {/* Title */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <label className="text-xs font-semibold text-foreground">
              عنوان کالا <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-muted-foreground font-mono">
              {toPersianDigits(title.length)} / ۱۰۰
            </span>
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: گوشی موبایل سامسونگ مدل Galaxy S24 Ultra ظرفیت ۲۵۶ گیگابایت"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
              validationErrors.title ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'
            }`}
          />
          {validationErrors.title && (
            <p className="text-xs text-rose-500 flex items-center gap-1 mt-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{validationErrors.title}</span>
            </p>
          )}
        </div>

        {/* Category & Price */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              دسته‌بندی کالا <span className="text-rose-500">*</span>
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nameFa}
                </option>
              ))}
            </select>
          </div>

          {/* Base Price (Toman) */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-foreground">
                قیمت پایه (تومان) <span className="text-rose-500">*</span>
              </label>
              {basePrice > 0 && (
                <span className="text-[11px] text-primary font-medium">
                  {formatToman(basePrice)}
                </span>
              )}
            </div>
            <input
              type="number"
              value={basePrice || ''}
              onChange={(e) => setBasePrice(Math.max(0, parseInt(e.target.value) || 0))}
              placeholder="مثال: ۱۲۵۰۰۰۰"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                validationErrors.basePrice ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'
              }`}
            />
            {validationErrors.basePrice && (
              <p className="text-xs text-rose-500 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{validationErrors.basePrice}</span>
              </p>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            توضیحات و مشخصات کالا <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="ویژگی‌ها، اقلام همراه، مشخصات فنی و شرایط استفاده از کالا را به طور کامل بنویسید..."
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 leading-relaxed ${
              validationErrors.description ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'
            }`}
          />
          {validationErrors.description && (
            <p className="text-xs text-rose-500 flex items-center gap-1 mt-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{validationErrors.description}</span>
            </p>
          )}
        </div>
      </div>

      {/* Image Uploader Card */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <ImageUploader images={images} onChange={setImages} />
        {validationErrors.images && (
          <p className="text-xs text-rose-500 flex items-center gap-1 mt-3">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{validationErrors.images}</span>
          </p>
        )}
      </div>

      {/* Submit Button */}
      <div className="flex items-center justify-end gap-3 pt-4">
        <Link
          href="/products"
          className="h-11 inline-flex items-center justify-center px-6 rounded-xl border border-foreground bg-transparent text-foreground text-sm font-bold hover:bg-foreground/5 transition-colors shadow-xs"
        >
          انصراف
        </Link>
        <button
          type="submit"
          disabled={isSubmitting}
          className="h-12 flex items-center gap-2 px-7 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-sm hover:opacity-95 transition-all active:scale-[0.99] disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>در حال ذخیره‌سازی...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{isEdit ? 'ذخیره تغییرات و همگام‌سازی' : 'ثبت نهایی محصول'}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
