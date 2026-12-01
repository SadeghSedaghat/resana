'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Sparkles,
  Wand2,
  Check,
  X,
  Save,
  AlertTriangle,
  Tag,
  Loader2,
  Info,
} from 'lucide-react';
import { CATEGORIES, ChannelType } from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { useToast } from '@/components/ui/Toast';

function AIAssistantInner() {
  const searchParams = useSearchParams();
  const initialProductId = searchParams.get('productId') || '';
  const { showToast } = useToast();

  const [products, setProducts] = useState<any[]>([]);
  const [selectedProductId, setSelectedProductId] = useState(initialProductId);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('cat-digital');
  const [tone, setTone] = useState<'PROFESSIONAL' | 'FRIENDLY' | 'PERSUASIVE' | 'TECHNICAL'>('PROFESSIONAL');
  const [targetChannel, setTargetChannel] = useState<ChannelType | ''>('');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const [editedTitle, setEditedTitle] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/products').then((r) => r.json()),
      fetch('/api/ai/history').then((r) => r.json()),
    ])
      .then(([pData, hData]) => {
        if (pData?.products) {
          setProducts(pData.products);
          if (initialProductId) {
            const found = pData.products.find((p: any) => p.id === initialProductId);
            if (found) {
              setTitle(found.title);
              setDescription(found.description);
              setCategoryId(found.categoryId);
            }
          }
        }
        if (hData?.history) setHistory(hData.history);
      })
      .catch(() => {});
  }, [initialProductId]);

  const handleSelectProduct = (pid: string) => {
    setSelectedProductId(pid);
    const found = products.find((p) => p.id === pid);
    if (found) {
      setTitle(found.title);
      setDescription(found.description);
      setCategoryId(found.categoryId);
    }
  };

  const handleGenerate = async () => {
    if (!title.trim()) {
      showToast('warning', 'عنوان محصول را وارد کنید یا یک محصول انتخاب نمایید.');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProductId || undefined,
          title,
          description,
          categoryId,
          tone,
          targetChannel: targetChannel || undefined,
          taskType: 'OPTIMIZE_MARKETPLACE',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تولید محتوا');

      setGenerationId(data.generationId);
      setResult(data.result);
      setEditedTitle(data.result.suggestedTitles?.[0] || title);
      setEditedDescription(data.result.generatedDescription || description);
      showToast('success', 'محتوای پیشنهادی با موفقیت تولید شد.');

      const hRes = await fetch('/api/ai/history').then((r) => r.json());
      if (hRes?.history) setHistory(hRes.history);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در تولید محتوا');
    } finally {
      setGenerating(false);
    }
  };

  const handleDecision = async (decision: 'ACCEPTED' | 'REJECTED' | 'EDITED') => {
    if (!generationId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/ai/history/${generationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          editedTitle,
          editedDescription,
          applyToProduct: Boolean(selectedProductId) && decision !== 'REJECTED',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در ثبت تصمیم');

      showToast('success', data.message);
      if (decision === 'REJECTED') {
        setResult(null);
      }
      const hRes = await fetch('/api/ai/history').then((r) => r.json());
      if (hRes?.history) setHistory(hRes.history);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در ذخیره');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-start pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-accent" />
            <span>دستیار هوشمند محتوای محصول</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            تولید عنوان، توضیحات، کلمات کلیدی، ویژگی‌ها، ممیزی نواقص و بهینه‌سازی برای باسلام، دیوار و دیجی‌کالا
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent/15 text-accent border border-accent/30 text-xs font-bold">
          <Info className="w-3.5 h-3.5" />
          {result?.providerLabel || 'Demo Mode (بدون کلید API خارجی)'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <div className="lg:col-span-5 bg-card border border-border rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-extrabold text-foreground border-b border-border pb-3">
            مشخصات ورودی محصول
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">انتخاب از محصولات موجود (اختیاری)</label>
            <select
              value={selectedProductId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs font-semibold"
            >
              <option value="">-- ورود دستی مشخصات --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">عنوان محصول *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: ساعت هوشمند ضدآب AMOLED"
              className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">دسته‌بندی</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.nameFa}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">لحن متن</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs"
              >
                <option value="PROFESSIONAL">حرفه‌ای و رسمی</option>
                <option value="PERSUASIVE">ترغیب‌کننده فروش</option>
                <option value="FRIENDLY">صمیمی (مناسب باسلام)</option>
                <option value="TECHNICAL">تخصصی و فنی</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">مناسب برای کدام غرفه</label>
            <select
              value={targetChannel}
              onChange={(e) => setTargetChannel(e.target.value as any)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs"
            >
              <option value="BASALAM">غرفه باسلام</option>
              <option value="">متن عمومی فروشگاه</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">توضیحات فعلی (اختیاری)</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="نکات کلیدی یا متن فعلی برای بهبود..."
              className="w-full p-3 rounded-xl border border-border bg-secondary text-xs leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="w-full h-11 rounded-xl bg-accent text-white font-bold text-xs flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            <span>تولید و بهینه‌سازی محتوا</span>
          </button>
        </div>

        {/* Review, Edit, Accept/Reject Panel */}
        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-3">
              <Sparkles className="w-10 h-10 text-accent mx-auto" />
              <h3 className="text-sm font-extrabold text-foreground">
                آماده تولید محتوای هوشمند
              </h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                مشخصات کالا را در ستون سمت راست وارد کنید تا دستیار رسانا عناوین پیشنهادی، توضیحات سئو، کلمات کلیدی، ویژگی‌ها و گزارش نواقص را تولید کند.
              </p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl p-5 space-y-5">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{result.disclaimerFa}</span>
              </div>

              {/* Suggested Titles */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground block">
                  عناوین پیشنهادی (کلیک برای انتخاب و ویرایش):
                </label>
                <div className="space-y-1.5">
                  {result.suggestedTitles.map((t: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setEditedTitle(t)}
                      className={`w-full text-start p-2.5 rounded-xl border text-xs transition-colors ${
                        editedTitle === t
                          ? 'bg-primary/15 border-primary text-primary font-bold'
                          : 'bg-secondary border-border text-foreground hover:border-primary/40'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs font-bold"
                />
              </div>

              {/* Editable Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground block">
                  توضیحات تولیدشده (قابل ویرایش پیش از ذخیره):
                </label>
                <textarea
                  rows={6}
                  value={editedDescription}
                  onChange={(e) => setEditedDescription(e.target.value)}
                  className="w-full p-3 rounded-xl border border-border bg-secondary text-xs leading-relaxed"
                />
              </div>

              {/* Keywords & Attributes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-primary" />
                    کلمات کلیدی پیشنهادی
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {result.keywords.map((kw: string) => (
                      <span key={kw} className="px-2.5 py-1 rounded-lg bg-secondary border border-border text-[11px] text-primary">
                        #{kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-foreground block">ویژگی‌های پیشنهادی</span>
                  <div className="space-y-1">
                    {result.suggestedAttributes.map((a: any, i: number) => (
                      <div key={i} className="text-[11px] flex justify-between bg-secondary px-2.5 py-1 rounded-lg border border-border">
                        <span className="text-muted-foreground">{a.name}:</span>
                        <span className="font-bold text-foreground">{a.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Missing Info Audit */}
              {result.missingInfoAudit?.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    شناسایی اطلاعات ناقص و نکات بهبود
                  </span>
                  <ul className="space-y-1.5 text-xs">
                    {result.missingInfoAudit.map((m: any, idx: number) => (
                      <li key={idx} className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-foreground">
                        {m.messageFa}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Marketplace Optimization */}
              <div className="space-y-2 pt-2 border-t border-border">
                <span className="text-xs font-bold text-foreground block">بهینه‌سازی اختصاصی مارکت‌پلیس‌ها</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {result.marketplaceOptimization.map((opt: any) => (
                    <div key={opt.channel} className="p-3 rounded-xl bg-secondary/60 border border-border space-y-1.5 text-xs">
                      <MarketplaceChip channel={opt.channel} size="sm" />
                      <p className="font-bold text-foreground">{opt.compliantTitle}</p>
                      {opt.notes.map((n: string, i: number) => (
                        <p key={i} className="text-[11px] text-muted-foreground">• {n}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Accept / Save / Reject */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDecision('REJECTED')}
                  className="h-10 px-4 rounded-xl border border-destructive/40 text-destructive text-xs font-bold inline-flex items-center gap-1.5 hover:bg-destructive/15"
                >
                  <X className="w-4 h-4" />
                  <span>رد پیشنهاد</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDecision('ACCEPTED')}
                  className="h-10 px-5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95"
                >
                  {selectedProductId ? <Save className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                  <span>{selectedProductId ? 'تایید و ذخیره روی محصول' : 'تایید محتوا'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Generation History */}
          {history.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-extrabold text-foreground">تاریخچه تولید محتوای اخیر</h3>
              <div className="space-y-2">
                {history.slice(0, 5).map((h) => (
                  <div key={h.id} className="p-2.5 rounded-xl bg-secondary/50 border border-border flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground truncate max-w-[260px]">
                      {(h.promptInput as any)?.title || 'تولید محتوا'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-muted-foreground">{h.providerMode}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                        {h.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-2xl bg-card border border-border animate-pulse" />}>
      <AIAssistantInner />
    </Suspense>
  );
}
