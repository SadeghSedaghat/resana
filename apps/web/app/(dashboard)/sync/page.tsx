'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  RotateCcw,
  XCircle,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Loader2,
  ListChecks,
} from 'lucide-react';
import { formatJalaliDate, toPersianDigits } from '@resana/shared';
import { MarketplaceChip } from '@/components/ui/MarketplaceChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SyncMatrixTable } from '@/components/sync/SyncMatrixTable';
import { useToast } from '@/components/ui/Toast';

export default function SyncDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'JOBS' | 'MATRIX'>('JOBS');
  const [jobs, setJobs] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (providerFilter !== 'ALL') params.set('provider', providerFilter);

      const res = await fetch(`/api/sync/jobs?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.jobs) {
        setJobs(data.jobs);
        setSummary(data.summary || {});
      }
    } catch {
      showToast('error', 'خطا در بارگذاری جاب‌های همگام‌سازی');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, providerFilter, showToast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleRetryJob = async (jobId: string) => {
    setRetryingId(jobId);
    try {
      const res = await fetch(`/api/sync/jobs/${jobId}/retry`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تلاش مجدد ناموفق بود');
      showToast('success', data.message || 'تلاش مجدد موفق بود.');
      await loadJobs();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در تلاش مجدد');
      await loadJobs();
    } finally {
      setRetryingId(null);
    }
  };

  const handleCancelJob = async (jobId: string) => {
    try {
      const res = await fetch(`/api/sync/jobs/${jobId}/cancel`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در لغو جاب');
      showToast('info', 'جاب لغو شد.');
      await loadJobs();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  return (
    <div className="space-y-6 text-start pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">وضعیت ارسال کالاها به باسلام</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            پیگیری وضعیت ارسال خودکار کالاها و تلاش مجدد در صورت بروز خطا
          </p>
        </div>

        <div className="flex items-center gap-2 bg-card border border-border p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('JOBS')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${tab === 'JOBS' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            تاریخچه ارسال‌ها
          </button>
          <button
            type="button"
            onClick={() => setTab('MATRIX')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${tab === 'MATRIX' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            وضعیت کالاها در غرفه‌ها
          </button>
        </div>
      </div>

      {tab === 'MATRIX' ? (
        <SyncMatrixTable />
      ) : (
        <div className="space-y-5">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'همه ارسال‌ها', value: summary.total || 0, color: 'text-foreground', icon: ListChecks },
              { label: 'ارسال موفق', value: summary.completed || 0, color: 'text-emerald-400', icon: CheckCircle2 },
              { label: 'در حال انجام', value: (summary.pending || 0) + (summary.processing || 0), color: 'text-amber-400', icon: Clock },
              { label: 'ناموفق', value: summary.failed || 0, color: 'text-rose-400', icon: AlertTriangle },
              { label: 'لغوشده', value: summary.cancelled || 0, color: 'text-slate-400', icon: XCircle },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="bg-card border border-border rounded-2xl p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{s.label}</span>
                    <Icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <span className={`text-xl font-black mt-1.5 block ${s.color}`}>
                    {toPersianDigits(s.value)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-3.5 rounded-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-border bg-secondary text-xs font-bold"
              >
                <option value="ALL">همه کانال‌ها</option>
                <option value="BASALAM">باسلام</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-border bg-secondary text-xs font-bold"
              >
                <option value="ALL">همه وضعیت‌ها</option>
                <option value="PENDING">در صف انتظار</option>
                <option value="PROCESSING">در حال ارسال</option>
                <option value="COMPLETED">ارسال موفق</option>
                <option value="FAILED">ناموفق</option>
                <option value="CANCELLED">لغوشده</option>
              </select>
            </div>

            <button
              type="button"
              onClick={loadJobs}
              className="h-9 px-3.5 rounded-xl border border-border bg-secondary hover:border-primary/40 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>بروزرسانی</span>
            </button>
          </div>

          {/* Jobs Table */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-secondary/80 border-b border-border text-muted-foreground">
                  <tr>
                    <th className="p-3.5">شناسه جاب</th>
                    <th className="p-3.5">ارائه‌دهنده</th>
                    <th className="p-3.5">عملیات</th>
                    <th className="p-3.5">وضعیت</th>
                    <th className="p-3.5">تلاش</th>
                    <th className="p-3.5">شروع / پایان</th>
                    <th className="p-3.5">پیام خطا</th>
                    <th className="p-3.5 text-end">اقدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {jobs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        هیچ جاب همگام‌سازی ثبت نشده است.
                      </td>
                    </tr>
                  ) : (
                    jobs.map((job) => (
                      <tr key={job.id} className="hover:bg-secondary/40">
                        <td className="p-3.5 font-mono text-[11px] text-muted-foreground">
                          {job.id.slice(0, 10)}...
                        </td>
                        <td className="p-3.5">
                          <MarketplaceChip channel={job.provider} size="sm" />
                        </td>
                        <td className="p-3.5 font-mono font-bold text-foreground">{job.type}</td>
                        <td className="p-3.5">
                          <StatusBadge status={job.status} />
                        </td>
                        <td className="p-3.5 font-mono">
                          {toPersianDigits(job.attempts)} / {toPersianDigits(job.maxRetries || 3)}
                        </td>
                        <td className="p-3.5 text-[11px] text-muted-foreground">
                          {formatJalaliDate(job.startedAt || job.createdAt)}
                        </td>
                        <td className="p-3.5 max-w-[240px]">
                          {job.errorMessage ? (
                            <span className="text-rose-400 text-[11px] line-clamp-2">{job.errorMessage}</span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="p-3.5 text-end">
                          <div className="flex items-center justify-end gap-1.5">
                            {job.status === 'FAILED' && (
                              <button
                                type="button"
                                disabled={retryingId === job.id}
                                onClick={() => handleRetryJob(job.id)}
                                className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold text-[11px] inline-flex items-center gap-1 disabled:opacity-50"
                              >
                                {retryingId === job.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <RotateCcw className="w-3 h-3" />
                                )}
                                <span>تلاش مجدد</span>
                              </button>
                            )}
                            {(job.status === 'PENDING' || job.status === 'PROCESSING') && (
                              <button
                                type="button"
                                onClick={() => handleCancelJob(job.id)}
                                className="px-3 py-1.5 rounded-lg border border-border text-muted-foreground hover:text-rose-400 text-[11px] font-bold"
                              >
                                لغو
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
