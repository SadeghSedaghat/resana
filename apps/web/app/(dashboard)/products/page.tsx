'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatToman, formatJalaliDate, toPersianDigits, CHANNELS, ChannelType, CATEGORIES } from '@resana/shared';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import {
  Package,
  PlusCircle,
  Search,
  Send,
  Edit3,
  Trash2,
  RefreshCw,
  ExternalLink,
  Layers,
  AlertTriangle,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react';

interface ProductItem {
  id: string;
  title: string;
  description: string;
  basePrice: number;
  categoryId: string;
  status: string;
  createdAt: string;
  images: { id?: string; url: string; isPrimary: boolean }[];
  listings: {
    id: string;
    channel: ChannelType;
    status: string;
    channelListingId: string | null;
    rejectionReason: string | null;
  }[];
}

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Publish Modal State
  const [publishModalProduct, setPublishModalProduct] = useState<ProductItem | null>(null);
  const [selectedChannels, setSelectedChannels] = useState<ChannelType[]>(['DIGIKALA', 'BASALAM', 'DIVAR']);
  const [isPublishing, setIsPublishing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const { showToast } = useToast();

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/products');
      const data = await res.json();
      if (res.ok && data.products) {
        setProducts(data.products);
      }
    } catch {
      showToast('error', 'خطا در بارگذاری محصولات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`آیا از حذف محصول «${title}» اطمینان دارید؟`)) return;

    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در حذف');

      showToast('success', 'محصول با موفقیت حذف شد.');
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      showToast('error', err.message || 'خطا در حذف');
    }
  };

  const handleOpenPublishModal = (product: ProductItem) => {
    setPublishModalProduct(product);
    setSelectedChannels(['DIGIKALA', 'BASALAM', 'DIVAR']);
    setValidationErrors([]);
  };

  const handleToggleChannel = (ch: ChannelType) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  };

  const handleExecutePublish = async () => {
    if (!publishModalProduct) return;
    if (selectedChannels.length === 0) {
      showToast('warning', 'حداقل یک کانال فروش را انتخاب کنید.');
      return;
    }

    setIsPublishing(true);
    setValidationErrors([]);

    try {
      const res = await fetch(`/api/products/${publishModalProduct.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channels: selectedChannels }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.validationErrors && data.validationErrors.length > 0) {
          setValidationErrors(data.validationErrors.map((e: any) => `[${e.channel}]: ${e.messageFa}`));
          showToast('error', 'اعتبارسنجی کانال‌ها ناموفق بود. خطاها را بررسی کنید.');
          return;
        }
        throw new Error(data.error || 'خطا در انتشار');
      }

      showToast('success', data.message || 'محصول برای انتشار در صف قرار گرفت.');
      if (data.skippedErrors && data.skippedErrors.length > 0) {
        setValidationErrors(data.skippedErrors.map((e: any) => `[${e.channel}]: ${e.messageFa}`));
      } else {
        setPublishModalProduct(null);
      }

      await fetchProducts();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در فرآیند انتشار');
    } finally {
      setIsPublishing(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'ALL' && p.categoryId !== selectedCategory) return false;
    if (search.trim() && !p.title.includes(search.trim())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">
            مدیریت <span className="text-primary font-bold">محصولات فروشگاه</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 font-normal">
            محصول را یک‌بار ایجاد کنید و با یک کلیک در دیجی‌کالا، باسلام و دیوار منتشر فرمایید.
          </p>
        </div>

        <Link
          href="/products/new"
          className="flex items-center gap-2 h-11 px-5 bg-primary text-primary-foreground font-bold text-sm rounded-xl shadow-sm hover:opacity-95 transition-all active:scale-[0.99]"
        >
          <PlusCircle className="w-4 h-4" />
          <span>ثبت محصول جدید</span>
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-card border border-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در میان عنوان محصولات..."
            className="w-full h-11 ps-9 pe-3.5 rounded-xl border border-input text-xs bg-card focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
          />
          <Search className="w-4 h-4 text-muted-foreground absolute start-3 top-3.5" />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="h-11 px-3.5 rounded-xl border border-input text-xs bg-card focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent shrink-0 font-medium"
        >
          <option value="ALL">همه دسته‌بندی‌ها</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameFa}
            </option>
          ))}
        </select>
      </div>

      {/* Products Grid / Cards */}
      {loading ? (
        <div className="p-16 text-center text-muted-foreground space-y-3 bg-card border border-border rounded-2xl">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-sm">در حال بارگذاری لیست کالاها...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-16 text-center text-muted-foreground space-y-3 bg-card border border-border rounded-2xl">
          <Package className="w-12 h-12 mx-auto opacity-40 text-primary" />
          <p className="text-base font-bold text-foreground">هیچ محصولی یافت نشد</p>
          <p className="text-xs max-w-sm mx-auto">
            هنوز کالایی ثبت نکرده‌اید یا کالایی با این فیلتر تطابق ندارد.
          </p>
          <Link
            href="/products/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت اولین محصول</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((product) => {
            const listingsMap = new Map(product.listings?.map((l) => [l.channel, l]));
            const primaryImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];

            return (
              <div
                key={product.id}
                className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  {/* Card Image Banner */}
                  <div className="h-44 w-full bg-secondary/40 relative overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primaryImage?.url || 'https://placehold.co/400x300?text=Rasana'}
                      alt={product.title}
                      className="w-full h-full object-cover transition-transform hover:scale-105 duration-300"
                    />
                    <div className="absolute top-2 start-2 bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {toPersianDigits(product.images?.length || 0)} تصویر
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 space-y-3 text-start">
                    <div>
                      <h3 className="font-bold text-sm text-foreground line-clamp-1" title={product.title}>
                        {product.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-border">
                      <span className="text-xs text-muted-foreground">قیمت پایه:</span>
                      <span className="text-sm font-extrabold text-primary">
                        {formatToman(product.basePrice)}
                      </span>
                    </div>

                    {/* Channel Sync Status Badges */}
                    <div className="pt-2 border-t border-border space-y-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground block">
                        وضعیت در مارکت‌پلیس‌ها:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(['DIGIKALA', 'BASALAM', 'DIVAR'] as ChannelType[]).map((ch) => {
                          const listing = listingsMap.get(ch);
                          const chMeta = CHANNELS[ch];
                          const st = listing ? listing.status : 'DRAFT';

                          return (
                            <div
                              key={ch}
                              className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg border border-border bg-secondary/50"
                            >
                              <span className="font-semibold text-foreground">{chMeta.nameFa}:</span>
                              <StatusBadge status={st} showIcon={false} className="py-0 px-1 text-[10px] border-0" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-3 bg-secondary/30 border-t border-border flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleOpenPublishModal(product)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow-xs hover:bg-primary/90 transition-all active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>انتشار در مارکت‌ها</span>
                  </button>

                  <Link
                    href={`/products/${product.id}/edit`}
                    className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                    title="ویرایش محصول"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Link>

                  <button
                    onClick={() => handleDelete(product.id, product.title)}
                    className="p-2 rounded-xl border border-border text-rose-500 hover:bg-rose-500/10 transition-colors"
                    title="حذف محصول"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Publish Modal */}
      {publishModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-card border border-border rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-start animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-foreground">انتشار و همگام‌سازی کالا</h3>
              </div>
              <button
                onClick={() => setPublishModalProduct(null)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <span className="text-xs text-muted-foreground block">کالای انتخابی:</span>
              <p className="font-semibold text-sm text-foreground mt-0.5 line-clamp-1">
                {publishModalProduct.title}
              </p>
              <p className="text-xs text-primary font-bold mt-1">
                {formatToman(publishModalProduct.basePrice)}
              </p>
            </div>

            {/* Validation Errors List */}
            {validationErrors.length > 0 && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>خطاهای اعتبارسنجی کانال‌های فروش:</span>
                </div>
                <ul className="space-y-1 list-disc list-inside ps-1 opacity-90 leading-relaxed">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Channels Selection */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-foreground block">
                مارکت‌پلیس‌های هدف را انتخاب کنید:
              </span>
              <div className="space-y-2">
                {(['DIGIKALA', 'BASALAM', 'DIVAR'] as ChannelType[]).map((ch) => {
                  const chMeta = CHANNELS[ch];
                  const isChecked = selectedChannels.includes(ch);

                  return (
                    <div
                      key={ch}
                      onClick={() => handleToggleChannel(ch)}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-primary bg-primary/5 text-foreground'
                          : 'border-border bg-secondary/30 text-muted-foreground opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            isChecked ? 'bg-primary border-primary text-primary-foreground' : 'border-border bg-card'
                          }`}
                        >
                          {isChecked && <CheckCircle2 className="w-4 h-4 fill-current" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs">{chMeta.nameFa}</span>
                            <span className="text-[10px] bg-secondary text-muted-foreground px-1.5 py-0.2 rounded border">
                              شبیه‌ساز
                            </span>
                          </div>
                          <span className="text-[11px] text-muted-foreground block mt-0.5">
                            {ch === 'DIGIKALA' ? 'تبدیل خودکار به ریال (x۱۰) + بررسی ناظر' : ch === 'BASALAM' ? 'تایید آنی + محاسبه تومانی' : 'آگهی ۳۰ روزه دیوار'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setPublishModalProduct(null)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-secondary"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleExecutePublish}
                disabled={isPublishing || selectedChannels.length === 0}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-md shadow-primary/25 hover:bg-primary/90 disabled:opacity-50"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>در حال اعتبارسنجی و ارسال...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>تایید و ارسال به صف همگام‌سازی</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
