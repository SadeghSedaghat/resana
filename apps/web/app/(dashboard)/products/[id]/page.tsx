import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAuth } from '@/lib/session';
import { createScopedDAL } from '@resana/db';
import {
  formatToman,
  formatJalaliDate,
  toPersianDigits,
  PRODUCT_STATUS_META,
  CATEGORIES,
} from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Edit3, Sparkles, ArrowRight, Package, Tag, Layers } from 'lucide-react';

export default async function ProductDetailsPage({ params }: { params: { id: string } }) {
  const ctx = await requireAuth();
  const dal = createScopedDAL(ctx.organizationId);

  let product = null;
  try {
    product = await dal.getProductById(params.id);
  } catch {
    notFound();
  }

  if (!product) {
    notFound();
  }

  const statusMeta = PRODUCT_STATUS_META[product.status] || PRODUCT_STATUS_META.ACTIVE;
  const category = CATEGORIES.find((c) => c.id === product.categoryId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-start pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="w-10 h-10 rounded-xl border border-border bg-card hover:bg-secondary flex items-center justify-center text-foreground"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-foreground">{product.title}</h1>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              SKU: {product.sku} · ثبت‌شده در {formatJalaliDate(product.createdAt, false)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/ai-assistant?productId=${product.id}`}
            className="h-10 px-4 rounded-xl bg-accent/15 border border-accent/40 text-accent text-xs font-bold inline-flex items-center gap-1.5 hover:bg-accent/25"
          >
            <Sparkles className="w-4 h-4" />
            <span>بهینه‌سازی با AI</span>
          </Link>
          <Link
            href={`/products/${product.id}/edit`}
            className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95"
          >
            <Edit3 className="w-4 h-4" />
            <span>ویرایش کالا</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Images */}
        <div className="lg:col-span-5 bg-card border border-border rounded-2xl p-4 space-y-3">
          <div className="aspect-square rounded-xl overflow-hidden bg-secondary border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.images?.[0]?.url || '/uploads/0873b085849dd731af6a15b2d99ced4f.png'}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.images.map((img, i) => (
                <div key={i} className="aspect-square rounded-lg overflow-hidden border border-border bg-secondary">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info & Specs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusMeta.badgeClass}`}>
                {statusMeta.labelFa}
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-primary" />
                {category?.nameFa || product.categoryId}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-3 rounded-xl bg-secondary/60 border border-border">
                <span className="text-[11px] text-muted-foreground block">قیمت فروش</span>
                <span className="text-base font-black text-primary mt-1 block">{formatToman(product.basePrice)}</span>
              </div>
              <div className="p-3 rounded-xl bg-secondary/60 border border-border">
                <span className="text-[11px] text-muted-foreground block">قیمت قبل تخفیف</span>
                <span className="text-sm font-bold text-foreground mt-1 block">
                  {product.originalPrice ? formatToman(product.originalPrice) : '—'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-secondary/60 border border-border">
                <span className="text-[11px] text-muted-foreground block">موجودی انبار</span>
                <span className="text-base font-black text-foreground mt-1 block">
                  {toPersianDigits(product.inventoryQuantity)} عدد
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xs font-bold text-muted-foreground">توضیحات محصول</h2>
              <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {product.attributes && product.attributes.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-border">
                <h2 className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-primary" />
                  <span>ویژگی‌های فنی</span>
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {product.attributes.map((a, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-secondary/50 border border-border text-xs flex justify-between">
                      <span className="text-muted-foreground">{a.name}:</span>
                      <span className="font-bold text-foreground">{a.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Marketplace Mappings */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              <span>وضعیت انتشار در مارکت‌پلیس‌ها</span>
            </h2>
            {(product.listings || []).length === 0 ? (
              <p className="text-xs text-muted-foreground">این محصول هنوز در هیچ مارکت‌پلیسی منتشر نشده است.</p>
            ) : (
              <div className="space-y-2">
                {product.listings!.map((l) => (
                  <div key={l.id} className="p-3 rounded-xl bg-secondary/50 border border-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <MarketplaceChip channel={l.channel} size="sm" showBadge />
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {l.channelListingId || 'بدون شناسه'}
                      </span>
                    </div>
                    <StatusBadge status={l.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
