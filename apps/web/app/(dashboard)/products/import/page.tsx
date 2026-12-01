'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Download,
  History,
  Loader2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { formatJalaliDate, formatToman, toPersianDigits } from '@resana/shared';

const TARGET_FIELDS = [
  { key: 'sku', label: 'کد کالا (SKU) *' },
  { key: 'title', label: 'عنوان محصول *' },
  { key: 'description', label: 'توضیحات' },
  { key: 'basePrice', label: 'قیمت پایه (تومان) *' },
  { key: 'originalPrice', label: 'قیمت قبل از تخفیف' },
  { key: 'inventoryQuantity', label: 'موجودی انبار' },
  { key: 'categoryId', label: 'شناسه دسته‌بندی' },
  { key: 'status', label: 'وضعیت (ACTIVE/DRAFT)' },
];

export default function ProductImportPage() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'update'>('skip');
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [previewData, setPreviewData] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/products/import');
      const data = await res.json();
      if (res.ok && data.history) setHistory(data.history);
    } catch {}
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handlePreview = async (targetFile?: File, customMapping?: Record<string, string>) => {
    const f = targetFile || file;
    if (!f) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', f);
      fd.append('action', 'preview');
      fd.append('duplicateStrategy', duplicateStrategy);
      fd.append('mapping', JSON.stringify(customMapping || mapping));

      const res = await fetch('/api/products/import', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در بررسی فایل');
      setPreviewData(data);
    } catch (err: any) {
      showToast('error', err.message || 'خطا در پیش‌نمایش فایل');
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('action', 'commit');
      fd.append('duplicateStrategy', duplicateStrategy);
      fd.append('mapping', JSON.stringify(mapping));

      const res = await fetch('/api/products/import', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در ثبت نهایی');

      showToast('success', data.message);
      setPreviewData(null);
      setFile(null);
      await loadHistory();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در ورود محصولات');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample =
      '\uFEFFsku,title,description,basePrice,originalPrice,inventoryQuantity,categoryId,status\r\n' +
      'IMP-1001,کیبورد مکانیکال بی‌سیم گیمینگ RGB,کیبورد مکانیکال با سوییچ قرمز کم‌صدا و نورپردازی قابل تنظیم مناسب برنامه‌نویسی و بازی,3200000,3600000,12,cat-digital,ACTIVE\r\n' +
      'IMP-1002,ماوس ارگونومیک بی‌سیم حرفه‌ای,ماوس بی‌سیم با دقت ۱۶۰۰۰ DPI و باتری قابل شارژ USB-C,1450000,,20,cat-digital,ACTIVE\r\n';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rasana-sample-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-start pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="w-10 h-10 rounded-xl border border-border bg-card hover:bg-secondary flex items-center justify-center"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-foreground">ورود گروهی محصولات (CSV / Excel)</h1>
            <p className="text-xs text-muted-foreground">
              اعتبارسنجی دقیق ردیف‌به‌ردیف، نگاشت ستون‌ها، تشخیص SKU تکراری و گزارش خطا پیش از ورود به دیتابیس
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadSampleCsv}
          className="h-10 px-4 rounded-xl border border-border bg-card hover:border-primary/40 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4 text-primary" />
          <span>دانلود فایل نمونه CSV</span>
        </button>
      </div>

      {/* Upload & Options */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2 space-y-2">
            <label className="text-xs font-bold text-foreground block">
              انتخاب فایل CSV یا Excel (.xlsx)
            </label>
            <label className="flex items-center justify-center gap-3 h-24 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 bg-secondary/40 cursor-pointer transition-colors px-4">
              <UploadCloud className="w-6 h-6 text-primary shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-foreground block">
                  {file ? file.name : 'برای انتخاب فایل کلیک کنید (.csv یا .xlsx)'}
                </span>
                <span className="text-muted-foreground text-[11px]">حداکثر حجم مجاز: ۵ مگابایت</span>
              </div>
              <input
                type="file"
                accept=".csv,.xlsx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFile(f);
                    handlePreview(f);
                  }
                }}
              />
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground block">رفتار در برابر SKU تکراری</label>
            <select
              value={duplicateStrategy}
              onChange={(e) => setDuplicateStrategy(e.target.value as 'skip' | 'update')}
              className="w-full h-11 px-3 rounded-xl border border-border bg-secondary text-xs font-bold"
            >
              <option value="skip">رد کردن ردیف تکراری (Skip)</option>
              <option value="update">به‌روزرسانی محصول موجود (Update)</option>
            </select>
            {file && (
              <button
                type="button"
                onClick={() => handlePreview()}
                disabled={loading}
                className="w-full h-10 rounded-xl bg-secondary border border-border hover:border-primary/40 text-xs font-bold"
              >
                بروزرسانی پیش‌نمایش
              </button>
            )}
          </div>
        </div>

        {/* Column Mapping */}
        {previewData?.headers && (
          <div className="pt-4 border-t border-border space-y-3">
            <h2 className="text-xs font-extrabold text-foreground">نگاشت ستون‌های فایل (Column Mapping)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {TARGET_FIELDS.map((tf) => (
                <div key={tf.key} className="space-y-1">
                  <label className="text-[11px] text-muted-foreground block">{tf.label}</label>
                  <select
                    value={mapping[tf.key] || ''}
                    onChange={(e) => {
                      const next = { ...mapping, [tf.key]: e.target.value };
                      setMapping(next);
                      handlePreview(undefined, next);
                    }}
                    className="w-full h-9 px-2 rounded-lg border border-border bg-secondary text-xs"
                  >
                    <option value="">تشخیص خودکار ({tf.key})</option>
                    {previewData.headers.map((h: string) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Validation Preview Report */}
      {previewData && (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-4 text-xs">
              <span className="font-bold text-foreground">
                کل ردیف‌ها: {toPersianDigits(previewData.totalRows)}
              </span>
              <span className="font-bold text-emerald-400">
                معتبر: {toPersianDigits(previewData.validRows)}
              </span>
              <span className="font-bold text-rose-400">
                خطا/رد شده: {toPersianDigits(previewData.failedRows)}
              </span>
            </div>

            <button
              type="button"
              disabled={loading || previewData.validRows === 0}
              onClick={handleCommit}
              className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>تایید و ورود {toPersianDigits(previewData.validRows)} محصول معتبر</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-secondary/70 border-b border-border text-muted-foreground">
                <tr>
                  <th className="p-2.5">ردیف</th>
                  <th className="p-2.5">SKU</th>
                  <th className="p-2.5">عنوان</th>
                  <th className="p-2.5">قیمت</th>
                  <th className="p-2.5">نتیجه اعتبارسنجی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {previewData.preview.map((row: any) => (
                  <tr key={row.row} className={row.valid ? '' : 'bg-rose-500/5'}>
                    <td className="p-2.5 font-mono">{toPersianDigits(row.row)}</td>
                    <td className="p-2.5 font-mono">{row.data?.sku || '—'}</td>
                    <td className="p-2.5">{row.data?.title || '—'}</td>
                    <td className="p-2.5">{row.data?.basePrice ? formatToman(Number(row.data.basePrice)) : '—'}</td>
                    <td className="p-2.5">
                      {row.valid ? (
                        <span className="text-emerald-400 font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {row.willUpdate ? 'معتبر (به‌روزرسانی)' : 'معتبر'}
                        </span>
                      ) : (
                        <span className="text-rose-400 font-semibold inline-flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {row.error}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          <span>تاریخچه عملیات ورود (Import History)</span>
        </h2>

        {history.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            هنوز هیچ فایل ورودی ثبت نشده است.
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((job) => (
              <div key={job.id} className="p-3 rounded-xl bg-secondary/50 border border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-4 h-4 text-primary" />
                  <div>
                    <span className="font-bold text-foreground block">{job.filename}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {formatJalaliDate(job.createdAt)} · فرمت {job.format}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-emerald-400 font-bold">واردشده: {toPersianDigits(job.importedRows)}</span>
                  <span className="text-rose-400 font-bold">ناموفق: {toPersianDigits(job.failedRows)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
