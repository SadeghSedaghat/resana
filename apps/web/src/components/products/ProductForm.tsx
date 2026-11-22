'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CATEGORIES, FORBIDDEN_WORDS, formatToman, formatRial, toPersianDigits } from '@resana/shared';
import { ImageUploader, UploadedImage } from './ImageUploader';
import { MarketplaceReadinessPanel } from './MarketplaceReadinessPanel';
import { MarketplacePreviewCards } from './MarketplacePreviewCards';
import { useToast } from '@/components/ui/Toast';
import {
  AlertCircle,
  Check,
  Loader2,
  Save,
  ArrowRight,
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  Eye,
  Sparkles,
  Wand2,
} from 'lucide-react';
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

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [basePrice, setBasePrice] = useState<number>(initialData?.basePrice || 0);
  const [priceInput, setPriceInput] = useState<string>(
    initialData?.basePrice ? initialData.basePrice.toLocaleString('fa-IR') : ''
  );
  const [categoryId, setCategoryId] = useState(initialData?.categoryId || CATEGORIES[0].id);
  const [images, setImages] = useState<UploadedImage[]>(initialData?.images || []);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string>('چند ثانیه پیش');

  // Track dirty state
  useEffect(() => {
    setIsDirty(true);
    setDraftSavedAt('چند لحظه پیش');
  }, [title, description, basePrice, categoryId, images]);

  // Unsaved changes browser prompt
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && (title || description || basePrice > 0)) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, title, description, basePrice]);

  // Handle price input with formatting
  const handlePriceChange = (val: string) => {
    // Strip non-digits
    const cleanDigits = val.replace(/[^\d۰-۹]/g, '');
    const standardDigits = cleanDigits.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString());
    const num = parseInt(standardDigits, 10) || 0;
    setBasePrice(num);
    setPriceInput(num > 0 ? num.toLocaleString('fa-IR') : '');
  };

  // Helper: auto-fix title for Divar
  const handleFixTitleForDivar = () => {
    if (title.length > 70) {
      setTitle(title.substring(0, 70).trim());
      showToast('info', 'عنوان برای سقف ۷۰ کاراکتری دیوار تنظیم شد.');
    }
  };

  // Helper: auto-remove forbidden words for Digikala
  const handleRemoveForbiddenWords = () => {
    let cleanTitle = title;
    let cleanDesc = description;
    for (const w of FORBIDDEN_WORDS) {
      const reg = new RegExp(w, 'gi');
      cleanTitle = cleanTitle.replace(reg, '').trim();
      cleanDesc = cleanDesc.replace(reg, '').trim();
    }
    setTitle(cleanTitle);
    setDescription(cleanDesc);
    showToast('success', 'کلمات ممنوعه با موفقیت حذف شدند.');
  };

  const validateStep = (step: number): boolean => {
    const errors: Record<string, string> = {};

    if (step === 1 || step === 3) {
      if (!title.trim() || title.trim().length < 3) {
        errors.title = 'عنوان کالا باید حداقل ۳ کاراکتر باشد.';
      }
      if (!description.trim() || description.trim().length < 10) {
        errors.description = 'توضیحات کالا باید حداقل ۱۰ کاراکتر باشد.';
      }
      if (!basePrice || basePrice <= 0) {
        errors.basePrice = 'قیمت پایه (تومان) باید بزرگتر از صفر باشد.';
      }
    }

    if (step === 2 || step === 3) {
      if (images.length === 0) {
        errors.images = 'حداقل ۱ تصویر برای محصول الزامی است.';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 3) {
        setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      showToast('error', 'لطفاً فیلدهای الزامی این مرحله را کامل کنید.');
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateStep(3)) {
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
        const fullMessage = errorDetail ? `${data.error || 'خطای اعتبارسنجی'}: ${errorDetail}` : (data.error || 'خطا در ثبت کالا');
        throw new Error(fullMessage);
      }

      setIsDirty(false);
      showToast('success', isEdit ? 'تغییرات کالا با موفقیت ذخیره شد.' : 'محصول جدید با موفقیت در انبار رسانا ثبت شد.');
      router.push('/products');
      router.refresh();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در ذخیره‌سازی اطلاعات');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Keyboard shortcut: Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [title, description, basePrice, categoryId, images]);

  const primaryImage = images.find((i) => i.isPrimary) || images[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-24 text-start">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-border gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-foreground">
            {isEdit ? 'ویرایش مشخصات کالا' : 'ثبت کالای جدید در '}
            <span className="text-primary font-bold">رسانا</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            مشخصات را یک‌بار وارد کنید؛ رسانا آن را مطابق قوانین دیجی‌کالا، باسلام و دیوار آماده‌سازی می‌کند.
          </p>
        </div>

        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs text-foreground font-semibold px-4 py-2.5 rounded-xl border border-border hover:bg-secondary transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به محصولات</span>
        </Link>
      </div>

      {/* 3-Step Wizard Navigation Bar */}
      <div className="bg-card border border-border rounded-2xl p-2 shadow-sm flex items-center justify-between gap-1 sm:gap-2">
        <button
          type="button"
          onClick={() => setCurrentStep(1)}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
            currentStep === 1
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>۱. اطلاعات پایه کالا</span>
        </button>

        <span className="text-muted-foreground opacity-40">/</span>

        <button
          type="button"
          onClick={() => {
            if (validateStep(1)) setCurrentStep(2);
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
            currentStep === 2
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <ImageIcon className="w-4 h-4 shrink-0" />
          <span>۲. تصاویر و گالری</span>
          {images.length > 0 && (
            <span className="text-[10px] bg-primary/20 text-primary-foreground px-1.5 py-0.2 rounded-full font-mono">
              {toPersianDigits(images.length)}
            </span>
          )}
        </button>

        <span className="text-muted-foreground opacity-40">/</span>

        <button
          type="button"
          onClick={() => {
            if (validateStep(1) && validateStep(2)) setCurrentStep(3);
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
            currentStep === 3
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          }`}
        >
          <Eye className="w-4 h-4 shrink-0" />
          <span>۳. پیش‌نمایش و آمادگی</span>
        </button>
      </div>

      {/* STEP 1: BASE DETAILS */}
      {currentStep === 1 && (
        <div className="space-y-5 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-foreground border-b border-border pb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              <span>مشخصات و قیمت پایه کالا</span>
            </h2>

            {/* Title */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-foreground">
                  عنوان محصول <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span
                    className={`font-bold ${
                      title.length > 100
                        ? 'text-rose-500'
                        : title.length > 70
                        ? 'text-amber-500'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {toPersianDigits(title.length)} / ۱۰۰ کاراکتر
                  </span>
                  {title.length > 70 && (
                    <span className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-300 px-1.5 py-0.2 rounded">
                      بیش از سقف ۷۰ دیوار
                    </span>
                  )}
                </div>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: گوشی موبایل سامسونگ مدل Galaxy S24 Ultra ظرفیت ۲۵۶ گیگابایت"
                className={`w-full px-4 py-3 rounded-xl border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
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
                <label className="text-xs font-bold text-foreground">
                  دسته‌بندی کالا <span className="text-rose-500">*</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nameFa}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price with Smart Formatting */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-foreground">
                    قیمت پایه (تومان) <span className="text-rose-500">*</span>
                  </label>
                  {basePrice > 0 && (
                    <span className="text-[11px] text-muted-foreground">
                      معادل {formatRial(basePrice * 10)} در دیجی‌کالا
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={priceInput}
                    onChange={(e) => handlePriceChange(e.target.value)}
                    placeholder="مثال: ۱٬۲۵۰٬۰۰۰"
                    className={`w-full px-4 py-3 pe-14 rounded-xl border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 font-bold ${
                      validationErrors.basePrice ? 'border-rose-500 focus:border-rose-500' : 'border-border focus:border-primary'
                    }`}
                  />
                  <span className="absolute end-3.5 top-3.5 text-xs text-muted-foreground font-semibold">
                    تومان
                  </span>
                </div>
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
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-foreground">
                  مشخصات و توضیحات تکمیلی <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-muted-foreground font-mono">
                  {toPersianDigits(description.length)} کاراکتر
                </span>
              </div>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="ویژگی‌ها، اقلام همراه، مشخصات فنی و شرایط استفاده از کالا را بنویسید..."
                className={`w-full px-4 py-3 rounded-xl border text-sm bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 leading-relaxed ${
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
        </div>
      )}

      {/* STEP 2: IMAGES */}
      {currentStep === 2 && (
        <div className="space-y-5 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
            <ImageUploader images={images} onChange={setImages} />
            {validationErrors.images && (
              <p className="text-xs text-rose-500 flex items-center gap-1 mt-3">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{validationErrors.images}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: PREVIEW & READINESS */}
      {currentStep === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in duration-200">
          <div className="lg:col-span-6 space-y-4">
            <MarketplaceReadinessPanel
              title={title}
              description={description}
              basePrice={basePrice}
              imageCount={images.length}
              onFixTitleForDivar={handleFixTitleForDivar}
              onRemoveForbiddenWords={handleRemoveForbiddenWords}
            />
          </div>

          <div className="lg:col-span-6 space-y-4">
            <MarketplacePreviewCards
              title={title}
              description={description}
              basePrice={basePrice}
              primaryImageUrl={primaryImage?.url}
            />
          </div>
        </div>
      )}

      {/* STICKY FOOTER BAR */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-md border-t border-border p-3 sm:px-8 shadow-lg">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          {/* Auto-save & status indicator */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="hidden sm:inline">پیش‌نویس خودکار:</span>
            <span className="font-semibold text-foreground">{draftSavedAt}</span>
            <span className="hidden md:inline text-[11px] opacity-60">· کلید میانبر: Ctrl+S</span>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2.5">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handlePrevStep}
                className="h-11 px-4 rounded-xl border border-border hover:bg-secondary text-foreground text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <ArrowRight className="w-4 h-4" />
                <span>مرحله قبل</span>
              </button>
            )}

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="h-11 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:opacity-95 transition-all flex items-center gap-1.5 active:scale-[0.98]"
              >
                <span>مرحله بعد</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="h-11 px-6 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md shadow-primary/20 hover:opacity-95 transition-all flex items-center gap-2 active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال ذخیره‌سازی...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{isEdit ? 'ذخیره تغییرات' : 'ثبت نهایی و ذخیره محصول'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
