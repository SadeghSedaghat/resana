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
    case 'COMPLETED':
      label = status === 'COMPLETED' ? 'تکمیل شده' : 'فعال (منتشرشده)';
      badgeClasses = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      icon = <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      break;
    case 'PENDING_REVIEW':
    case 'PENDING':
      label = status === 'PENDING' ? 'در صف انتظار' : 'در انتظار بازبینی';
      badgeClasses = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      icon = <Clock className="w-3.5 h-3.5 text-amber-400" />;
      break;
    case 'QUEUED':
    case 'PROCESSING':
    case 'SYNCING':
      label = 'در حال همگام‌سازی';
      badgeClasses = 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
      icon = <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />;
      break;
    case 'REJECTED':
      label = 'رد شده';
      badgeClasses = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      icon = <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />;
      break;
    case 'FAILED':
      label = 'ناموفق / خطا';
      badgeClasses = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      icon = <XCircle className="w-3.5 h-3.5 text-rose-400" />;
      break;
    case 'CANCELLED':
      label = 'لغو شده';
      badgeClasses = 'bg-slate-500/15 text-slate-300 border-slate-500/30';
      icon = <XCircle className="w-3.5 h-3.5 text-slate-400" />;
      break;
    case 'DRAFT':
    default:
      label = 'پیش‌نویس';
      badgeClasses = 'bg-secondary text-muted-foreground border-border';
      icon = <FileEdit className="w-3.5 h-3.5 opacity-70" />;
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeClasses} ${className}`}
    >
      {showIcon && icon}
      <span>{label}</span>
    </span>
  );
}
