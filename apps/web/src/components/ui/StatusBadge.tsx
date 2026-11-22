import React from 'react';
import { ListingStatusEnum } from '@resana/shared';
import { CheckCircle2, Clock, AlertOctagon, XCircle, FileEdit, RefreshCw } from 'lucide-react';

interface StatusBadgeProps {
  status: ListingStatusEnum | string;
  className?: string;
  showIcon?: boolean;
}

export function StatusBadge({ status, className = '', showIcon = true }: StatusBadgeProps) {
  let label = 'نامشخص';
  let badgeClasses = 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  let icon = <FileEdit className="w-3.5 h-3.5" />;

  switch (status) {
    case 'LIVE':
      label = 'منتشر شده (فعال)';
      badgeClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800';
      icon = <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      break;
    case 'PENDING_REVIEW':
      label = 'در انتظار بازبینی ناظر';
      badgeClasses = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800 animate-pulse';
      icon = <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      break;
    case 'QUEUED':
      label = 'در صف همگام‌سازی';
      badgeClasses = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800';
      icon = <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin" />;
      break;
    case 'SYNCING':
      label = 'در حال ارسال...';
      badgeClasses = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800';
      icon = <RefreshCw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 animate-spin" />;
      break;
    case 'REJECTED':
      label = 'رد شده توسط ناظر';
      badgeClasses = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800';
      icon = <AlertOctagon className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      break;
    case 'FAILED':
      label = 'خطا در ارتباط';
      badgeClasses = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800';
      icon = <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      break;
    case 'DRAFT':
    default:
      label = 'منتشر نشده (پیش‌نویس)';
      badgeClasses = 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
      icon = <FileEdit className="w-3.5 h-3.5 text-slate-500" />;
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${badgeClasses} ${className}`}
    >
      {showIcon && icon}
      <span>{label}</span>
    </span>
  );
}
