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
  let badgeClasses = 'bg-muted text-muted-foreground border-border';
  let icon = <FileEdit className="w-3.5 h-3.5" />;

  switch (status) {
    case 'LIVE':
      label = 'منتشر شده (فعال)';
      badgeClasses = 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
      icon = <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />;
      break;
    case 'PENDING_REVIEW':
      label = 'در انتظار بازبینی ناظر';
      badgeClasses = 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 animate-pulse';
      icon = <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />;
      break;
    case 'QUEUED':
      label = 'در صف همگام‌سازی';
      badgeClasses = 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
      icon = <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin" />;
      break;
    case 'SYNCING':
      label = 'در حال ارسال...';
      badgeClasses = 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
      icon = <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin" />;
      break;
    case 'REJECTED':
      label = 'رد شده توسط ناظر';
      badgeClasses = 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
      icon = <AlertOctagon className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      break;
    case 'FAILED':
      label = 'خطا در ارتباط';
      badgeClasses = 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
      icon = <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />;
      break;
    case 'DRAFT':
    default:
      label = 'منتشر نشده (پیش‌نویس)';
      badgeClasses = 'bg-muted text-muted-foreground border-border';
      icon = <FileEdit className="w-3.5 h-3.5 opacity-60" />;
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${badgeClasses} ${className}`}
    >
      {showIcon && icon}
      <span>{label}</span>
    </span>
  );
}
