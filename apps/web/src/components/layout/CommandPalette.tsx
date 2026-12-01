'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  LayoutDashboard,
  Package,
  ShoppingCart,
  PlusCircle,
  Store,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  History,
  Settings,
  FileSpreadsheet,
  FileCode2,
  X,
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
    { id: 'nav-overview', title: 'پیشخوان', description: 'خلاصه وضعیت فروشگاه و گزارش اتصال باسلام', category: 'صفحات', icon: LayoutDashboard, action: () => router.push('/overview') },
    { id: 'nav-products', title: 'محصولات', description: 'کالاها، قیمت و موجودی فروشگاه', category: 'صفحات', icon: Package, action: () => router.push('/products') },
    { id: 'nav-ai', title: 'دستیار نوشتن متن کالا', description: 'پیشنهاد عنوان و توضیحات جذاب برای کالاها', category: 'صفحات', icon: Sparkles, action: () => router.push('/ai-assistant') },
    { id: 'nav-sync', title: 'وضعیت ارسال خودکار', description: 'پیگیری ارسال کالاها به باسلام و تلاش مجدد', category: 'صفحات', icon: RefreshCw, action: () => router.push('/sync') },
    { id: 'nav-activity', title: 'تاریخچه کارها', description: 'گزارش کارهای انجام‌شده در فروشگاه', category: 'صفحات', icon: History, action: () => router.push('/activity') },
    { id: 'nav-settings', title: 'تنظیمات فروشگاه و همکاران', description: 'اطلاعات فروشگاه و دسترسی همکاران', category: 'صفحات', icon: Settings, action: () => router.push('/settings') },
    { id: 'act-new-product', title: 'افزودن محصول جدید', description: 'ثبت کالای تازه در فروشگاه', category: 'عملیات سریع', icon: PlusCircle, action: () => router.push('/products/new') },
    { id: 'act-import', title: 'ثبت گروهی با اکسل', description: 'ورود چند محصول هم‌زمان با فایل اکسل', category: 'عملیات سریع', icon: FileSpreadsheet, action: () => router.push('/products/import') },
    { id: 'act-basalam', title: 'مدیریت غرفه باسلام', description: 'اتصال به غرفه باسلام و مشاهده کالاهای آپلود شده', category: 'عملیات سریع', icon: Store, action: () => router.push('/basalam') },
    { id: 'act-mock', title: 'بخش آزمایش وضعیت‌های سیستم', description: 'آزمایش رفتار سیستم هنگام خطاهای شبکه', category: 'عملیات سریع', icon: SlidersHorizontal, action: () => router.push('/mock-control') },
  ];

  const filtered = commands.filter(
    (c) =>
      c.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      c.description.toLowerCase().includes(query.trim().toLowerCase())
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
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      handleExecute(filtered[selectedIndex]);
    }
  };

  useEffect(() => {
    (window as any).__openCommandPalette = () => setIsOpen(true);
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-card border border-border rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden text-start animate-in zoom-in-95">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-secondary/50">
          <Search className="w-4 h-4 text-primary shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDownNav}
            placeholder="جستجو در صفحات و عملیات سریع... (Ctrl+K)"
            className="flex-1 bg-transparent text-xs focus:outline-none font-medium text-foreground"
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

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              موردی یافت نشد.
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
                  className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-colors ${isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-foreground'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${isSelected ? 'bg-black/20' : 'bg-secondary text-primary'
                        }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold block">{item.title}</span>
                      <span className={`text-[10px] block ${isSelected ? 'opacity-80' : 'text-muted-foreground'}`}>
                        {item.description}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-black/20' : 'bg-secondary text-muted-foreground'
                      }`}
                  >
                    {item.category}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-secondary/50 border-t border-border flex items-center justify-between text-[10px] text-muted-foreground font-mono">
          <span>Enter: انتخاب · ↑ ↓: جابجایی</span>
          <span>Esc: بستن</span>
        </div>
      </div>
    </div>
  );
}
