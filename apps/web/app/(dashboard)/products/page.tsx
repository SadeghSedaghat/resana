'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  formatToman,
  toPersianDigits,
  ChannelType,
  CATEGORIES,
  PRODUCT_STATUS_META,
  ProductStatusEnum,
} from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { PublishModal } from '@/components/products/PublishModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import {
  Package,
  PlusCircle,
  Search,
  Send,
  Edit3,
  Trash2,
  Eye,
  FileSpreadsheet,
  Download,
  RefreshCw,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react';

interface ProductItem {
  id: string;
  sku: string;
  title: string;
  description: string;
  basePrice: number;
  originalPrice: number | null;
  inventoryQuantity: number;
  categoryId: string;
  status: ProductStatusEnum;
  createdAt: string;
  images: { id?: string; url: string; isPrimary: boolean }[];
  listings: {
    id: string;
    channel: ChannelType;
    status: string;
    channelListingId: string | null;
  }[];
}

const categoryMap = new Map(CATEGORIES.map((c) => [c.id, c.nameFa]));

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('createdAt');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  const [publishModalProduct, setPublishModalProduct] = useState<ProductItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ ids: string[]; title: string } | null>(null);

  const { showToast } = useToast();

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (selectedCategory !== 'ALL') params.set('categoryId', selectedCategory);
      if (selectedStatus !== 'ALL') params.set('status', selectedStatus);
      params.set('sortBy', sortBy);

      const res = await fetch(`/api/products?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.products) {
        setProducts(data.products);
      }
    } catch {
      showToast('error', 'خطا در بارگذاری محصولات');
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, selectedStatus, sortBy, showToast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length && products.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    setBulkLoading(true);
    try {
      if (confirmDelete.ids.length === 1) {
        const res = await fetch(`/api/products/${confirmDelete.ids[0]}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'خطا در حذف');
      } else {
        const res = await fetch('/api/products/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productIds: confirmDelete.ids, action: 'DELETE' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'خطا در حذف گروهی');
      }

      showToast('success', 'حذف با موفقیت انجام شد.');
      setSelectedIds([]);
      setConfirmDelete(null);
      await fetchProducts();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در حذف');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleBulkAction = async (action: 'SET_STATUS' | 'SYNC', status?: ProductStatusEnum) => {
    if (selectedIds.length === 0) return;
    setBulkLoading(true);
    try {
      const res = await fetch('/api/products/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds: selectedIds, action, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'عملیات گروهی ناموفق بود');
      showToast('success', data.message);
      setSelectedIds([]);
      await fetchProducts();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در عملیات گروهی');
    } finally {
      setBulkLoading(false);
    }
  };

  return (
    <div className="space-y-5 text-start pb-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">محصولات و موجودی فروشگاه</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            مدیریت ساده کالاها، قیمت، موجودی، فایل اکسل و ارسال به غرفه باسلام
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/products/export?format=csv"
            className="h-10 px-3.5 rounded-xl border border-border bg-card hover:border-primary/40 text-xs font-bold text-foreground inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-primary" />
            <span>خروجی CSV</span>
          </a>
          <a
            href="/api/products/export?format=xlsx"
            className="h-10 px-3.5 rounded-xl border border-border bg-card hover:border-primary/40 text-xs font-bold text-foreground inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>خروجی Excel</span>
          </a>
          <Link
            href="/products/import"
            className="h-10 px-3.5 rounded-xl border border-border bg-card hover:border-primary/40 text-xs font-bold text-foreground inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-accent" />
            <span>ورود گروهی</span>
          </Link>
          <Link
            href="/products/new"
            className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت کالای جدید</span>
          </Link>
        </div>
      </div>

      {/* Filters & Sort */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 bg-card border border-border p-3.5 rounded-2xl">
        <div className="lg:col-span-5 relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس عنوان یا کد SKU..."
            className="w-full h-10 ps-9 pe-3 rounded-xl border border-border text-xs bg-secondary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Search className="w-4 h-4 text-muted-foreground absolute start-3 top-3" />
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="lg:col-span-2 h-10 px-3 rounded-xl border border-border text-xs bg-secondary font-semibold"
        >
          <option value="ALL">همه وضعیت‌ها</option>
          <option value="ACTIVE">فعال</option>
          <option value="DRAFT">پیش‌نویس</option>
          <option value="OUT_OF_STOCK">ناموجود</option>
          <option value="ARCHIVED">بایگانی‌شده</option>
        </select>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="lg:col-span-3 h-10 px-3 rounded-xl border border-border text-xs bg-secondary font-semibold"
        >
          <option value="ALL">همه دسته‌بندی‌ها</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameFa}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="lg:col-span-2 h-10 px-3 rounded-xl border border-border text-xs bg-secondary font-semibold"
        >
          <option value="createdAt">جدیدترین</option>
          <option value="price">قیمت</option>
          <option value="inventory">موجودی</option>
          <option value="title">نام محصول</option>
        </select>
      </div>

      {/* Bulk Operations Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-primary/10 border border-primary/30 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold text-primary">
            {toPersianDigits(selectedIds.length)} محصول انتخاب شده است
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() => handleBulkAction('SET_STATUS', 'ACTIVE')}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold"
            >
              فعال‌سازی
            </button>
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() => handleBulkAction('SET_STATUS', 'ARCHIVED')}
              className="px-3 py-1.5 rounded-xl bg-violet-500/20 text-violet-300 border border-violet-500/30 font-bold"
            >
              بایگانی
            </button>
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() => handleBulkAction('SYNC')}
              className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-bold flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>همگام‌سازی گروهی</span>
            </button>
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() =>
                setConfirmDelete({
                  ids: selectedIds,
                  title: `${toPersianDigits(selectedIds.length)} محصول انتخاب‌شده`,
                })
              }
              className="px-3 py-1.5 rounded-xl bg-destructive/20 text-destructive border border-destructive/30 font-bold"
            >
              حذف گروهی
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="p-12 text-center bg-card border border-border rounded-2xl max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/15 text-primary mx-auto flex items-center justify-center">
            <Package className="w-8 h-8" />
          </div>
          <h3 className="text-base font-extrabold text-foreground">
            هنوز محصولی در این سازمان ثبت نشده است
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            می‌توانید محصولات فعلی خود را از فایل CSV یا Excel وارد کنید یا اولین محصول خود را ثبت نمایید.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products/import"
              className="h-10 px-4 rounded-xl border border-border bg-secondary text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-primary" />
              <span>ورود گروهی CSV/Excel</span>
            </Link>
            <Link
              href="/products/new"
              className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>ثبت کالای جدید</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Card Grid Select All Strip */}
          <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-2 font-bold text-foreground hover:text-primary transition-colors"
            >
              {selectedIds.length === products.length && products.length > 0 ? (
                <CheckSquare className="w-4 h-4 text-primary" />
              ) : (
                <Square className="w-4 h-4" />
              )}
              <span>انتخاب همه ({toPersianDigits(products.length)} کالا)</span>
            </button>
            <span>برای انتشار در غرفه باسلام روی «انتشار» بزنید</span>
          </div>

          {/* Responsive Product Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {products.map((product) => {
              const stMeta = PRODUCT_STATUS_META[product.status] || PRODUCT_STATUS_META.ACTIVE;
              const isSelected = selectedIds.includes(product.id);
              const activeListings = (product.listings || []).filter(
                (l) => l.status === 'LIVE' || l.status === 'PENDING_REVIEW'
              );
              const primaryImage =
                product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url;

              return (
                <article
                  key={product.id}
                  className={`bg-card border rounded-2xl overflow-hidden flex flex-col justify-between transition-all ${isSelected
                    ? 'border-primary ring-2 ring-primary/25'
                    : 'border-border hover:border-primary/40'
                    }`}
                >
                  {/* Card Thumbnail + Selection + Status */}
                  <div className="relative h-44 bg-secondary/70 border-b border-border overflow-hidden">
                    {primaryImage ? (
                      <img
                        src={primaryImage}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground gap-1.5">
                        <Package className="w-10 h-10 opacity-40" />
                        <span className="text-[11px]">بدون تصویر محصول</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleSelect(product.id)}
                      aria-label={`انتخاب ${product.title}`}
                      className="absolute top-3 start-3 w-8 h-8 rounded-xl bg-background/85 backdrop-blur border border-border flex items-center justify-center text-foreground hover:border-primary transition-colors"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-primary" />
                      ) : (
                        <Square className="w-4 h-4 text-muted-foreground" />
                      )}
                    </button>

                    <span
                      className={`absolute top-3 end-3 px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur ${stMeta.badgeClass}`}
                    >
                      {stMeta.labelFa}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span>{categoryMap.get(product.categoryId) || product.categoryId}</span>
                        <span>کد کالا: {product.sku}</span>
                      </div>

                      <Link
                        href={`/products/${product.id}`}
                        className="font-extrabold text-sm text-foreground hover:text-primary line-clamp-2 leading-snug block"
                      >
                        {product.title}
                      </Link>
                    </div>

                    {/* Price & Inventory */}
                    <div className="flex items-end justify-between gap-2 pt-2 border-t border-border/70">
                      <div>
                        <span className="text-[10px] text-muted-foreground block">موجودی انبار</span>
                        <span
                          className={`text-xs font-bold ${product.inventoryQuantity === 0
                            ? 'text-destructive'
                            : product.inventoryQuantity <= 5
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                            }`}
                        >
                          {toPersianDigits(product.inventoryQuantity)} عدد
                        </span>
                      </div>

                      <div className="text-end">
                        {product.originalPrice && product.originalPrice > product.basePrice && (
                          <span className="text-[11px] text-muted-foreground line-through block">
                            {formatToman(product.originalPrice)}
                          </span>
                        )}
                        <span className="text-base font-black text-primary">
                          {formatToman(product.basePrice)}
                        </span>
                      </div>
                    </div>

                    {/* Synced Marketplaces */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeListings.length > 0 ? (
                        activeListings.map((l) => (
                          <MarketplaceChip
                            key={l.id}
                            channel={l.channel}
                            size="sm"
                          />
                        ))
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          هنوز در مارکت‌پلیسی منتشر نشده است
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="px-4 py-3 bg-secondary/40 border-t border-border flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setPublishModalProduct(product)}
                      className="h-9 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>ارسال به باسلام</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <Link
                        href={`/ai?productId=${product.id}`}
                        title="بهینه‌سازی هوش مصنوعی"
                        className="p-2 rounded-lg border border-border hover:border-accent/40 text-accent hover:bg-accent/10"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        href={`/products/${product.id}`}
                        title="مشاهده جزئیات"
                        className="p-2 rounded-lg border border-border hover:border-primary/40 text-foreground"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        href={`/products/${product.id}/edit`}
                        title="ویرایش"
                        className="p-2 rounded-lg border border-border hover:border-primary/40 text-foreground"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ ids: [product.id], title: product.title })}
                        title="حذف"
                        className="p-2 rounded-lg border border-border hover:border-destructive/40 text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <PublishModal
        product={publishModalProduct}
        isOpen={Boolean(publishModalProduct)}
        onClose={() => setPublishModalProduct(null)}
        onSuccess={fetchProducts}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="تایید حذف محصول"
        description={`آیا از حذف «${confirmDelete?.title}» اطمینان دارید؟ این عملیات قابل بازگشت فوری از رابط کاربری نیست.`}
        confirmLabel="حذف محصول"
        loading={bulkLoading}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
