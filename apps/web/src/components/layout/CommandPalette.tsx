'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  Package,
  PlusCircle,
  Network,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  HelpCircle,
  X,
  ArrowLeft,
} from 'lucide-react';

interface CommandItem {
  id: string;
  title: string;
  description: string;
  category: 'صفحات' | 'عملیات سریع';
  icon: any;
  action: () => void;
}

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const commands: CommandItem[] = [
    {
      id: 'nav-overview',
      title: 'پیشخوان (Overview)',
      description: 'مشاهده آمار فروشگاه و چک‌لیست راه‌اندازی',
      category: 'صفحات',
      icon: LayoutDashboard,
      action: () => router.push('/overview'),
    },
    {
      id: 'nav-products',
      title: 'لیست محصولات',
      description: 'انبار کالاها و انتشار متمرکز',
      category: 'صفحات',
      icon: Package,
      action: () => router.push('/products'),
    },
    {
      id: 'nav-new-product',
      title: 'ثبت کالای جدید',
      description: 'افزودن محصول جدید با بررسی زنده قوانین',
      category: 'عملیات سریع',
      icon: PlusCircle,
      action: () => router.push('/products/new'),
    },
    {
      id: 'nav-sync',
      title: 'داشبورد همگام‌سازی (Sync Matrix)',
      description: 'پایش وضعیت زنده صف و تایید ناظران',
      category: 'صفحات',
      icon: RefreshCw,
      action: () => router.push('/sync'),
    },
    {
      id: 'nav-connections',
      title: 'اتصال مارکت‌پلیس‌ها',
      description: 'مدیریت کلیدهای دیجی‌کالا، باسلام و دیوار',
      category: 'صفحات',
      icon: Network,
      action: () => router.push('/connections'),
    },
    {
      id: 'nav-mock',
      title: 'تنظیمات شبیه‌ساز و آزمون آشوب',
      description: 'آزمایش سناریوهای تاخیر و خطای ۵۰۳',
      category: 'صفحات',
      icon: SlidersHorizontal,
      action: () => router.push('/mock-control'),
    },
    {
      id: 'act-tour',
      title: 'شروع مجدد تور راهنما',
      description: 'آشنایی مجدد با امکانات رسانا',
      category: 'عملیات سریع',
      icon: HelpCircle,
      action: () => {
        if (typeof window !== 'undefined' && (window as any).__replayResanaTour) {
          (window as any).__replayResanaTour();
        }
      },
    },
  ];

  const filtered = commands.filter((c) =>
    c.title.includes(query.trim()) || c.description.includes(query.trim())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleExecute = (item: CommandItem) => {
    setIsOpen(false);
    item.action();
  };

  const handleKeyDownNav = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filtered.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        handleExecute(filtered[selectedIndex]);
      }
    }
  };

  // Expose opener globally
  useEffect(() => {
    (window as any).__openCommandPalette = () => setIsOpen(true);
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-card border border-border rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden text-start animate-in zoom-in-95">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-secondary/30">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDownNav}
            placeholder="جستجو در بخش‌ها، محصولات و عملیات سریع... (Ctrl+K)"
            className="flex-1 bg-transparent text-sm focus:outline-none font-medium text-foreground"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg text-muted-foreground hover:bg-secondary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              موردی مطابق با جستجوی شما یافت نشد.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;

              return (
                <div
                  key={item.id}
                  onClick={() => handleExecute(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'hover:bg-secondary text-foreground'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block">{item.title}</span>
                      <span
                        className={`text-[11px] block mt-0.5 ${
                          isSelected ? 'text-white/80' : 'text-muted-foreground'
                        }`}
                      >
                        {item.description}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-secondary text-muted-foreground'
                    }`}
                  >
                    {item.category}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-secondary/40 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground font-mono">
          <span>انتخاب: Enter · جابجایی: ↑ ↓</span>
          <span>بستن: Esc</span>
        </div>
      </div>
    </div>
  );
}
