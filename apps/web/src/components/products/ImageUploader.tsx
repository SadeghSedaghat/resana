'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, Star, ArrowRight, ArrowLeft, Loader2, Image as ImageIcon } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export interface UploadedImage {
  id?: string;
  key: string;
  url: string;
  order: number;
  isPrimary: boolean;
}

interface ImageUploaderProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  maxImages?: number;
}

export function ImageUploader({ images, onChange, maxImages = 10 }: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > maxImages) {
      showToast('warning', `حداکثر ${maxImages} تصویر برای هر محصول مجاز است.`);
      return;
    }

    setIsUploading(true);
    const newUploaded: UploadedImage[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Client size check (5MB)
        if (file.size > 5 * 1024 * 1024) {
          showToast('error', `تصویر «${file.name}» بیش از ۵ مگابایت است.`);
          continue;
        }

        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'خطا در بارگذاری تصویر');
        }

        newUploaded.push({
          key: data.image.key,
          url: data.image.url,
          order: images.length + newUploaded.length,
          isPrimary: images.length === 0 && newUploaded.length === 0,
        });
      }

      const updated = [...images, ...newUploaded];
      // Ensure at least one primary
      if (!updated.some((img) => img.isPrimary) && updated.length > 0) {
        updated[0].isPrimary = true;
      }

      onChange(updated);
      showToast('success', `${newUploaded.length} تصویر با موفقیت بارگذاری شد.`);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در آپلود تصاویر');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSetPrimary = (index: number) => {
    const updated = images.map((img, i) => ({
      ...img,
      isPrimary: i === index,
    }));
    onChange(updated);
  };

  const handleDelete = (index: number) => {
    const wasPrimary = images[index]?.isPrimary;
    const filtered = images.filter((_, i) => i !== index);

    // Reassign order
    const updated = filtered.map((img, i) => ({
      ...img,
      order: i,
      isPrimary: wasPrimary && i === 0 ? true : img.isPrimary,
    }));

    if (!updated.some((img) => img.isPrimary) && updated.length > 0) {
      updated[0].isPrimary = true;
    }

    onChange(updated);
  };

  const handleMove = (index: number, direction: 'prev' | 'next') => {
    const targetIndex = direction === 'prev' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);

    const updated = copy.map((img, i) => ({
      ...img,
      order: i,
    }));

    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <label className="text-sm font-semibold text-foreground flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-primary" />
          <span>گالری تصاویر محصول</span>
          <span className="text-xs font-normal text-muted-foreground">
            (تعداد فعلی: {images.length} از {maxImages})
          </span>
        </label>

        {/* Marketplace Image Limit Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-[11px] px-2.5 py-0.5 rounded-full border font-bold flex items-center gap-1 ${
              images.length >= 3
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800'
                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:border-amber-800'
            }`}
          >
            <span>دیجی‌کالا:</span>
            <span>حداقل ۳ ({images.length}/۳)</span>
          </span>

          <span
            className={`text-[11px] px-2.5 py-0.5 rounded-full border font-bold flex items-center gap-1 ${
              images.length <= 5
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800'
                : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:border-rose-800'
            }`}
          >
            <span>دیوار:</span>
            <span>حداکثر ۵ ({images.length}/۵)</span>
          </span>

          <span className="text-[11px] px-2.5 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800 font-bold">
            باسلام: سقف ۱۰
          </span>
        </div>
      </div>

      {/* Upload Zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors duration-200 flex flex-col items-center justify-center gap-2 ${
          isUploading
            ? 'border-primary/50 bg-primary/5 pointer-events-none'
            : 'border-border hover:border-primary/60 hover:bg-secondary/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        {isUploading ? (
          <div className="flex flex-col items-center gap-2 text-primary">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs font-medium">در حال بررسی متادیتا، حذف اطلاعات مکانی EXIF و بارگذاری...</span>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-1">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">برای انتخاب تصاویر کلیک کنید یا فایل‌ها را بکشید و رها کنید</p>
            <p className="text-xs text-muted-foreground">نکته: برای دیجی‌کالا حداقل ۳ تصویر و برای دیوار حداکثر ۵ تصویر توصیه می‌شود.</p>
          </>
        )}
      </div>

      {/* Image Preview Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pt-2">
          {images.map((img, index) => (
            <div
              key={img.key || index}
              className={`relative group rounded-xl border overflow-hidden bg-card transition-all ${
                img.isPrimary
                  ? 'border-primary ring-2 ring-primary/20 shadow-sm'
                  : 'border-border hover:border-muted-foreground/30'
              }`}
            >
              <div className="aspect-square w-full relative bg-secondary/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={`تصویر شماره ${index + 1}`}
                  className="w-full h-full object-cover"
                />

                {/* Primary Badge */}
                {img.isPrimary && (
                  <div className="absolute top-2 start-2 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-sm">
                    <Star className="w-3 h-3 fill-current" />
                    <span>تصویر اصلی</span>
                  </div>
                )}

                {/* Actions Overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                  <div className="flex justify-between items-center">
                    {!img.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(index)}
                        title="انتخاب به عنوان تصویر اصلی"
                        className="p-1 rounded-lg bg-white/20 hover:bg-white/40 text-white transition-colors"
                      >
                        <Star className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(index)}
                      title="حذف تصویر"
                      className="p-1 rounded-lg bg-rose-500/80 hover:bg-rose-600 text-white ms-auto transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Reorder Arrows */}
                  <div className="flex justify-center gap-2">
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMove(index, 'prev')}
                        title="انتقال به قبل"
                        className="p-1 rounded-lg bg-white/20 hover:bg-white/40 text-white transition-colors"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                    {index < images.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleMove(index, 'next')}
                        title="انتقال به بعد"
                        className="p-1 rounded-lg bg-white/20 hover:bg-white/40 text-white transition-colors"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
