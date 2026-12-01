import React from 'react';

interface RasanaLogoProps {
  variant?: 'full' | 'mark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function RasanaLogo({
  variant = 'full',
  size = 'md',
  className = '',
}: RasanaLogoProps) {
  if (variant === 'mark') {
    const dim =
      size === 'sm' ? 'w-9 h-9 p-1' : size === 'lg' ? 'w-14 h-14 p-1.5' : 'w-10 h-10 p-1.5';
    return (
      <div
        className={`${dim} rounded-xl bg-white border border-border/80 shadow-sm flex items-center justify-center shrink-0 overflow-hidden ${className}`}
      >
        <img
          src="/images/rasana-mark.png"
          alt="رسانا"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const heightCls = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12' : 'h-9';
  const padCls = size === 'sm' ? 'px-2.5 py-1' : size === 'lg' ? 'px-4 py-2' : 'px-3 py-1.5';

  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-white border border-border/80 shadow-sm shrink-0 ${padCls} ${className}`}
    >
      <img
        src="/images/rasana-logo.png"
        alt="لوگوی رسانا"
        className={`${heightCls} w-auto object-contain`}
      />
    </div>
  );
}
