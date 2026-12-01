'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CATEGORIES,
  FORBIDDEN_WORDS,
  formatRial,
  toPersianDigits,
  ProductStatusEnum,
} from '@resana/shared';
import { ImageUploader, UploadedImage } from './ImageUploader';
import { MarketplaceReadinessPanel } from './MarketplaceReadinessPanel';
import { MarketplacePreviewCards } from './MarketplacePreviewCards';
import { useToast } from '@/components/ui/Toast';
import {
  AlertCircle,
  Loader2,
  Save,
  ArrowRight,
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  Eye,
  Sparkles,
  Plus,
  Trash2,
} from 'lucide-react';

interface ProductFormProps {
  initialData?: {
    id?: string;
    sku?: string;
    title: string;
    description: string;
    basePrice: number;
    originalPrice?: number | null;
    inventoryQuantity?: number;
    categoryId: string;
    status?: ProductStatusEnum;
    attributes?: { name: string; value: string }[];
    images: UploadedImage[];
  };
  isEdit?: boolean;
}

export function ProductForm({ initialData, isEdit = false }: ProductFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  const [sku, setSku] = useState(initialData?.sku || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [basePrice, setBasePrice] = useState<number>(initialData?.basePrice || 0);
  const [priceInput, setPriceInput] = useState<string>(
    initialData?.basePrice ? initialData.basePrice.toLocaleString('fa-IR') : ''
  );
  const [originalPrice, setOriginalPrice] = useState<string>(
    initialData?.originalPrice ? String(initialData.originalPrice) : ''
  );
  const [inventoryQuantity, setInventoryQuantity] = useState<number>(
    initialData?.inventoryQuantity ?? 10
  );
  const [status, setStatus] = useState<ProductStatusEnum>(initialData?.status || 'ACTIVE');
  const [categoryId, setCategoryId] = useState(initialData?.categoryId || CATEGORIES[0].id);
  const [attributes, setAttributes] = useState<{ name: string; value: string }[]>(
    initialData?.attributes || []
  );
  const [images, setImages] = useState<UploadedImage[]>(initialData?.images || []);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handlePriceChange = (val: string) => {
    const cleanDigits = val.replace(/[^\d۰-۹]/g, '');
    const standardDigits = cleanDigits.replace(/[۰-۹]/g, (d) =>
      '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString()
    );
    const num = parseInt(standardDigits, 10) || 0;
    setBasePrice(num);
    setPriceInput(num > 0 ? num.toLocaleString('fa-IR') : '');
  };

  const handleQuickAI = async () => {
    if (!title || title.trim().length < 2) {
      showToast('warning', 'ابتدا عنوان اولیه محصول را وارد کنید.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: initialData?.id,
          title,
          description,
          categoryId,
          basePrice,
          attributes,
          taskType: 'GENERATE_DESCRIPTION',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تولید محتوا');
      if (data.result?.generatedDescription) {
        setDescription(data.result.generatedDescription);
      }
      if (data.result?.suggestedAttributes && attributes.length === 0) {
        setAttributes(data.result.suggestedAttributes.slice(0, 4));
      }
      showToast('success', `محتوا در حالت ${data.result?.providerMode === 'LIVE' ? 'هوش مصنوعی' : 'دمو'} تولید شد.`);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در دستیار AI');
    } finally {
      setAiLoading(false);
    }
  };

  const handleFixTitleForDivar = () => {
    if (title.length > 70) {
      setTitle(title.substring(0, 70).trim());
      showToast('info', 'عنوان برای سقف ۷۰ کاراکتری دیوار تنظیم شد.');
    }
  };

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
    showToast('success', 'کلمات ممنوعه حذف شدند.');
  };

  const validateStep = (step: number): boolean => {
    const errors: Record<string, string> = {};
    if (step === 1 || step === 3) {
      if (!title.trim() || title.trim().length < 3) errors.title = 'عنوان کالا باید حداقل ۳ کاراکتر باشد.';
      if (!description.trim() || description.trim().length < 10) errors.description = 'توضیحات کالا باید حداقل ۱۰ کاراکتر باشد.';
      if (!basePrice || basePrice <= 0) errors.basePrice = 'قیمت پایه باید بزرگتر از صفر باشد.';
      if (sku && !/^[A-Za-z0-9_-]+$/.test(sku)) errors.sku = 'کد SKU فقط شامل حروف انگلیسی، اعداد، - و _ است.';
    }
    if (step === 2 || step === 3) {
      if (images.length === 0) errors.images = 'حداقل ۱ تصویر برای محصول الزامی است.';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 3) setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3);
    } else {
      showToast('error', 'لطفاً فیلدهای الزامی این مرحله را کامل کنید.');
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
        ...(sku.trim() ? { sku: sku.trim() } : {}),
        title: title.trim(),
        description: description.trim(),
        basePrice: Number(basePrice),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        inventoryQuantity: Number(inventoryQuantity),
        status,
        categoryId,
        attributes: attributes.filter((a) => a.name.trim() && a.value.trim()),
        images,
      };

      const url = isEdit && initialData?.id ? `/api/products/${initialData.id}` : '/api/products';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.details?.join(' | ') || data.error || 'خطا در ثبت کالا';
        throw new Error(msg);
      }

      showToast('success', isEdit ? 'تغییرات کالا ذخیره شد.' : 'محصول جدید با موفقیت ثبت شد.');
      router.push('/products');
      router.refresh();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در ذخیره‌سازی اطلاعات');
    } finally {
      setIsSubmitting(false);
    }
  };

  const primaryImage = images.find((i) => i.isPrimary) || images[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-24 text-start">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-border gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-foreground">
            {isEdit ? 'ویرایش مشخصات محصول' : 'ثبت محصول جدید در '}
            <span className="text-primary">رسانا</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            تعریف SKU، قیمت، موجودی، ویژگی‌ها و بررسی آمادگی برای مارکت‌پلیس‌ها
          </p>
        </div>

        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs text-foreground font-semibold px-4 py-2.5 rounded-xl border border-border hover:bg-secondary"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به محصولات</span>
        </Link>
      </div>

      {/* Stepper */}
      <div className="bg-card border border-border rounded-2xl p-2 flex items-center justify-between gap-2">
        {[
          { step: 1, label: '۱. اطلاعات و موجودی', icon: FileText },
          { step: 2, label: '۲. تصاویر کالا', icon: ImageIcon },
          { step: 3, label: '۳. پیش‌نمایش و ثبت', icon: Eye },
        ].map((item) => {
          const Icon = item.icon;
          const active = currentStep === item.step;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setCurrentStep(item.step as 1 | 2 | 3)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
                active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {currentStep === 1 && (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="font-bold text-foreground">عنوان محصول *</label>
                <span className="font-mono text-muted-foreground">{toPersianDigits(title.length)} / ۱۰۰</span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: هدفون بی‌سیم نویز کنسلینگ"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              {validationErrors.title && (
                <p className="text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {validationErrors.title}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">کد یکتا (SKU)</label>
              <input
                type="text"
                dir="ltr"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="RSN-1001 (اختیاری)"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              {validationErrors.sku && <p className="text-xs text-rose-400">{validationErrors.sku}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">دسته‌بندی *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-border bg-secondary text-xs font-semibold"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.nameFa}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="font-bold text-foreground">قیمت پایه (تومان) *</label>
                {basePrice > 0 && <span className="text-[10px] text-primary">{formatRial(basePrice * 10)}</span>}
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={priceInput}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder="۱٬۲۵۰٬۰۰۰"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary text-sm font-bold"
              />
              {validationErrors.basePrice && <p className="text-xs text-rose-400">{validationErrors.basePrice}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">قیمت قبل تخفیف (تومان)</label>
              <input
                type="number"
                dir="ltr"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="اختیاری"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">موجودی *</label>
                <input
                  type="number"
                  min={0}
                  value={inventoryQuantity}
                  onChange={(e) => setInventoryQuantity(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-11 px-3 rounded-xl border border-border bg-secondary text-xs font-bold"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">وضعیت</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatusEnum)}
                  className="w-full h-11 px-2 rounded-xl border border-border bg-secondary text-xs font-bold"
                >
                  <option value="ACTIVE">فعال</option>
                  <option value="DRAFT">پیش‌نویس</option>
                  <option value="OUT_OF_STOCK">ناموجود</option>
                  <option value="ARCHIVED">بایگانی</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">توضیحات محصول *</label>
              <button
                type="button"
                onClick={handleQuickAI}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/15 text-accent border border-accent/30 text-[11px] font-bold hover:bg-accent/25"
              >
                {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>تولید توضیحات هوشمند (AI)</span>
              </button>
            </div>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مشخصات کامل کالا..."
              className="w-full p-3.5 rounded-xl border border-border bg-secondary text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {validationErrors.description && <p className="text-xs text-rose-400">{validationErrors.description}</p>}
          </div>

          {/* Dynamic Attributes */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">ویژگی‌های فنی (Attributes)</label>
              <button
                type="button"
                onClick={() => setAttributes([...attributes, { name: '', value: '' }])}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن ویژگی</span>
              </button>
            </div>
            {attributes.map((attr, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={attr.name}
                  onChange={(e) => {
                    const next = [...attributes];
                    next[idx].name = e.target.value;
                    setAttributes(next);
                  }}
                  placeholder="نام ویژگی (مثلاً: رنگ)"
                  className="flex-1 h-10 px-3 rounded-xl border border-border bg-secondary text-xs"
                />
                <input
                  type="text"
                  value={attr.value}
                  onChange={(e) => {
                    const next = [...attributes];
                    next[idx].value = e.target.value;
                    setAttributes(next);
                  }}
                  placeholder="مقدار (مثلاً: مشکی)"
                  className="flex-1 h-10 px-3 rounded-xl border border-border bg-secondary text-xs"
                />
                <button
                  type="button"
                  onClick={() => setAttributes(attributes.filter((_, i) => i !== idx))}
                  className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <ImageUploader images={images} onChange={setImages} />
          {validationErrors.images && (
            <p className="text-xs text-rose-400 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {validationErrors.images}
            </p>
          )}
        </div>
      )}

      {currentStep === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6">
            <MarketplaceReadinessPanel
              title={title}
              description={description}
              basePrice={basePrice}
              imageCount={images.length}
              onFixTitleForDivar={handleFixTitleForDivar}
              onRemoveForbiddenWords={handleRemoveForbiddenWords}
            />
          </div>
          <div className="lg:col-span-6">
            <MarketplacePreviewCards
              title={title}
              description={description}
              basePrice={basePrice}
              primaryImageUrl={primaryImage?.url}
            />
          </div>
        </div>
      )}

      <div className="fixed bottom-0 inset-x-0 z-40 bg-secondary/95 backdrop-blur-md border-t border-border p-3 sm:px-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <span className="text-xs text-muted-foreground">
            مرحله {toPersianDigits(currentStep)} از ۳
          </span>
          <div className="flex items-center gap-2.5">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep((p) => (p - 1) as 1 | 2 | 3)}
                className="h-10 px-4 rounded-xl border border-border text-xs font-bold flex items-center gap-1"
              >
                <ArrowRight className="w-4 h-4" />
                <span>مرحله قبل</span>
              </button>
            )}
            {currentStep < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1"
              >
                <span>مرحله بعد</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="h-10 px-6 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{isEdit ? 'ذخیره تغییرات' : 'ثبت نهایی محصول'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
