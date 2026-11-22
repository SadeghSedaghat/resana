'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatToman, toPersianDigits, ChannelType, CATEGORIES } from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PublishModal } from '@/components/products/PublishModal';
import { SeedDemoDataButton } from '@/components/common/SeedDemoDataButton';
import { useToast } from '@/components/ui/Toast';
import {
  Package,
  PlusCircle,
  Search,
  Send,
  Edit3,
  Trash2,
  Check,
  X,
  Loader2,
  DollarSign,
  Sparkles,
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

  // Quick Inline Price Edit State
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [tempPrice, setTempPrice] = useState<number>(0);
  const [savingPrice, setSavingPrice] = useState(false);

  const { showToast } = useToast();

  const fetchProducts = async (silent: boolean = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch('/api/products');
      const data = await res.json();
      if (res.ok && data.products) {
        setProducts(data.products);
      }
    } catch {
      showToast('error', 'خطا در بارگذاری محصولات');
    } finally {
      if (!silent) setLoading(false);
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

  // Inline Quick Price Edit with Undo
  const handleStartPriceEdit = (p: ProductItem) => {
    setEditingPriceId(p.id);
    setTempPrice(p.basePrice);
  };

  const handleSavePriceEdit = async (product: ProductItem) => {
    if (!tempPrice || tempPrice <= 0) {
      showToast('error', 'قیمت وارد شده نامعتبر است.');
      return;
    }
    const previousPrice = product.basePrice;
    setSavingPrice(true);

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ basePrice: tempPrice }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تغییر قیمت');

      // Optimistic update
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, basePrice: tempPrice } : p))
      );
      setEditingPriceId(null);

      // Undo Toast
      showToast(
        'success',
        `قیمت کالا با موفقیت به ${formatToman(tempPrice)} تغییر یافت و در مارکت‌ها همگام شد.`,
        'به‌روزرسانی قیمت',
        {
          label: 'بازگردانی',
          onClick: async () => {
            await fetch(`/api/products/${product.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ basePrice: previousPrice }),
            });
            setProducts((prev) =>
              prev.map((p) => (p.id === product.id ? { ...p, basePrice: previousPrice } : p))
            );
            showToast('info', `قیمت به ${formatToman(previousPrice)} بازگردانده شد.`);
          },
        }
      );
    } catch (err: any) {
      showToast('error', err.message || 'خطا در ثبت قیمت');
    } finally {
      setSavingPrice(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'ALL' && p.categoryId !== selectedCategory) return false;
    if (search.trim() && !p.title.includes(search.trim())) return false;
    return true;
  });

  return (
    <div className="space-y-6 text-start">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">
            مدیریت و انبار <span className="text-primary font-bold">محصولات</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 font-normal">
            محصول را یک‌بار ثبت کنید و با یک کلیک در دیجی‌کالا، باسلام و دیوار منتشر فرمایید.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <SeedDemoDataButton onSuccess={() => fetchProducts(true)} variant="secondary" />
          <Link
            href="/products/new"
            className="flex items-center gap-2 h-11 px-5 bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-sm hover:opacity-95 transition-all active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت کالای جدید</span>
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-card border border-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در میان عنوان کالاهای ثبت شده..."
            className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-input text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <Search className="w-4 h-4 text-muted-foreground absolute start-3.5 top-3.5" />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="h-11 px-3.5 rounded-xl border border-input text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shrink-0 font-semibold"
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
        /* Layout-Matching Skeleton */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm space-y-4 p-4 animate-pulse"
            >
              <div className="h-44 bg-secondary rounded-2xl w-full" />
              <div className="space-y-2">
                <div className="h-4 bg-secondary rounded-lg w-3/4" />
                <div className="h-3 bg-secondary rounded-lg w-1/2" />
              </div>
              <div className="h-8 bg-secondary rounded-xl w-full" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        /* Rich Empty State with Flat SVG Illustration */
        <div className="p-12 text-center text-muted-foreground space-y-4 bg-card border border-border rounded-3xl max-w-xl mx-auto shadow-sm">
          <div className="w-20 h-20 rounded-3xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <Package className="w-10 h-10" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-foreground">
              {search ? 'کالایی با این عنوان یافت نشد' : 'هنوز کالایی در انبار رسانا ثبت نشده است'}
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              {search
                ? 'فیلتر دسته‌بندی یا عبارت جستجو را تغییر دهید.'
                : 'برای شروع، اولین کالای خود را اضافه کنید یا با یک کلیک داده‌های نمونه دمو را بارگذاری نمایید.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <SeedDemoDataButton onSuccess={() => fetchProducts(true)} variant="primary" />
            <Link
              href="/products/new"
              className="h-10 px-5 rounded-xl border border-border hover:bg-secondary text-foreground text-xs font-bold transition-colors inline-flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4 text-primary" />
              <span>ثبت دستی کالا</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProducts.map((product) => {
            const listingsMap = new Map(product.listings?.map((l) => [l.channel, l]));
            const primaryImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];
            const isEditingThisPrice = editingPriceId === product.id;

            return (
              <div
                key={product.id}
                className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between card-hover-lift group text-start"
              >
                <div>
                  {/* Card Image Banner */}
                  <div className="h-48 w-full bg-secondary/40 relative overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primaryImage?.url || 'https://placehold.co/400x300?text=Rasana'}
                      alt={product.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute top-3 start-3 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
                      {toPersianDigits(product.images?.length || 0)} تصویر
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 space-y-3.5">
                    <div>
                      <h3
                        className="font-black text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors"
                        title={product.title}
                      >
                        {product.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    {/* Inline Price with Quick-Edit */}
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <span className="text-xs text-muted-foreground font-medium">قیمت پایه:</span>

                      {isEditingThisPrice ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={tempPrice || ''}
                            onChange={(e) => setTempPrice(Math.max(0, parseInt(e.target.value) || 0))}
                            className="w-24 px-2 py-1 rounded-lg border border-primary text-xs bg-background font-bold text-foreground text-start"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePriceEdit(product)}
                            disabled={savingPrice}
                            className="p-1 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50"
                            title="ذخیره قیمت"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPriceId(null)}
                            className="p-1 rounded-lg border border-border text-muted-foreground hover:bg-secondary"
                            title="انصراف"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 group/price">
                          <span className="text-sm font-black text-primary">
                            {formatToman(product.basePrice)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartPriceEdit(product)}
                            className="p-1 rounded-md opacity-40 group-hover/price:opacity-100 hover:bg-secondary text-muted-foreground transition-all"
                            title="تغییر سریع قیمت"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Channel Sync Status Chips */}
                    <div className="pt-2 border-t border-border space-y-2">
                      <span className="text-[11px] font-bold text-muted-foreground block">
                        وضعیت در مارکت‌پلیس‌ها:
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['DIGIKALA', 'BASALAM', 'DIVAR'] as ChannelType[]).map((ch) => {
                          const listing = listingsMap.get(ch);
                          const st = listing ? listing.status : 'DRAFT';

                          return (
                            <div
                              key={ch}
                              className="p-2 rounded-xl border border-border bg-secondary/30 flex flex-col items-center justify-center gap-1 text-center"
                            >
                              <MarketplaceChip channel={ch} size="sm" />
                              <StatusBadge status={st} showIcon={false} className="py-0 px-1.5 text-[9px] border-0" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-3.5 bg-secondary/30 border-t border-border flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPublishModalProduct(product)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 bg-primary text-primary-foreground text-xs font-bold rounded-xl shadow-xs hover:opacity-95 transition-all active:scale-[0.98]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>انتشار در ۳ مارکت</span>
                  </button>

                  <Link
                    href={`/products/${product.id}/edit`}
                    className="p-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                    title="ویرایش مشخصات"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleDelete(product.id, product.title)}
                    className="p-2.5 rounded-xl border border-border text-rose-500 hover:bg-rose-500/10 transition-colors"
                    title="حذف کالا"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Publish Modal Component */}
      <PublishModal
        product={publishModalProduct}
        isOpen={Boolean(publishModalProduct)}
        onClose={() => setPublishModalProduct(null)}
        onSuccess={() => fetchProducts(true)}
      />
    </div>
  );
}
