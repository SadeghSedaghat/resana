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
  const meta = CHANNELS[ch] || { nameFa: channel, isSimulated: true };

  let colorClasses = 'bg-secondary text-foreground border-border';
  let dotColor = 'bg-primary';

  if (ch === 'DIGIKALA') {
    colorClasses = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    dotColor = 'bg-rose-500';
  } else if (ch === 'BASALAM') {
    colorClasses = 'bg-orange-500/15 text-orange-300 border-orange-500/30';
    dotColor = 'bg-orange-500';
  } else if (ch === 'DIVAR') {
    colorClasses = 'bg-red-500/15 text-red-300 border-red-500/30';
    dotColor = 'bg-red-500';
  } else if (ch === 'MANUAL') {
    colorClasses = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    dotColor = 'bg-emerald-400';
  }

  const sizeClasses =
    size === 'sm'
      ? 'text-[10px] px-2 py-0.5 rounded-md gap-1'
      : 'text-xs px-2.5 py-1 rounded-lg gap-1.5 font-bold';

  return (
    <span
      className={`inline-flex items-center border font-bold transition-colors select-none ${sizeClasses} ${colorClasses} ${className}`}
    >
      {ch === 'BASALAM' ? (
        <span className="w-3.5 h-3.5 rounded-sm bg-white p-0.5 inline-flex items-center justify-center shrink-0">
          <img src="/images/basalam-mark.png" alt="باسلام" className="w-full h-full object-contain" />
        </span>
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
      )}
      <span>{meta.nameFa}</span>
      {showBadge && meta.isSimulated && (
        <span className="text-[9px] opacity-80 font-normal ms-0.5">Demo</span>
      )}
    </span>
  );
}
