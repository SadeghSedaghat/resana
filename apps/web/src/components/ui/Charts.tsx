'use client';

import React, { useState } from 'react';
import { formatToman, formatJalaliDate, toPersianDigits } from '@resana/shared';

interface SeriesPoint {
  date: string;
  revenue: number;
  orders: number;
}

export function RevenueAreaChart({ data }: { data: SeriesPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  if (!data || data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-muted-foreground">
        داده‌ای برای نمایش نمودار در این بازه زمانی ثبت نشده است.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.revenue), 1);
  const width = 640;
  const height = 200;
  const padX = 16;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = data.map((d, i) => {
    const x = padX + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const y = padY + plotH - (d.revenue / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <div className="relative w-full">
      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="mb-2 flex items-center justify-between px-3 py-2 rounded-xl bg-secondary border border-border text-xs">
          <span className="text-muted-foreground">{formatJalaliDate(points[hoveredIdx].date, false)}</span>
          <div className="flex items-center gap-3">
            <span className="font-bold text-primary">{formatToman(points[hoveredIdx].revenue)}</span>
            <span className="text-muted-foreground">({toPersianDigits(points[hoveredIdx].orders)} سفارش)</span>
          </div>
        </div>
      )}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 overflow-visible">
        <defs>
          <linearGradient id="rasanaBrandGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + plotH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#2A483E"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          );
        })}
        <path d={areaPath} fill="url(#rasanaBrandGrad)" />
        <path d={linePath} fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, idx) => (
          <g key={idx}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 6 : 3.5}
              fill={hoveredIdx === idx ? '#F59E0B' : '#10B981'}
              stroke="#081612"
              strokeWidth="2"
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function HorizontalBarList({
  items,
}: {
  items: { label: string; value: number; formattedValue: string; subLabel?: string; color?: string }[];
}) {
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const pct = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={idx} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground">{item.label}</span>
                {item.subLabel && (
                  <span className="text-[11px] text-muted-foreground">{item.subLabel}</span>
                )}
              </div>
              <span className="font-bold text-primary">{item.formattedValue}</span>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden border border-border/60">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: item.color || 'linear-gradient(90deg, #10B981, #F59E0B)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
