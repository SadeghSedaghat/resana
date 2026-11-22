import React from 'react';
import { ChannelType, CHANNELS } from '@resana/shared';

interface MarketplaceChipProps {
  channel: ChannelType | string;
  size?: 'sm' | 'md';
  showBadge?: boolean;
  className?: string;
}

export function MarketplaceChip({
  channel,
  size = 'md',
  showBadge = false,
  className = '',
}: MarketplaceChipProps) {
  const ch = channel.toUpperCase() as ChannelType;
  const meta = CHANNELS[ch] || { nameFa: channel };

  let colorClasses = 'bg-secondary text-foreground border-border';
  let dotColor = 'bg-primary';

  if (ch === 'DIGIKALA') {
    // Digikala red-orange
    colorClasses = 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20';
    dotColor = 'bg-rose-500';
  } else if (ch === 'BASALAM') {
    // Basalam emerald
    colorClasses = 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    dotColor = 'bg-emerald-500';
  } else if (ch === 'DIVAR') {
    // Divar dark red / crimson
    colorClasses = 'bg-red-700/10 text-red-800 dark:text-red-300 border-red-700/20';
    dotColor = 'bg-red-700';
  }

  const sizeClasses =
    size === 'sm'
      ? 'text-[10px] px-2 py-0.5 rounded-md gap-1'
      : 'text-xs px-2.5 py-1 rounded-lg gap-1.5 font-bold';

  return (
    <span
      className={`inline-flex items-center border font-bold transition-colors select-none ${sizeClasses} ${colorClasses} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
      <span>{meta.nameFa}</span>
      {showBadge && (
        <span className="text-[9px] opacity-75 font-normal ms-0.5">شبیه‌ساز</span>
      )}
    </span>
  );
}
