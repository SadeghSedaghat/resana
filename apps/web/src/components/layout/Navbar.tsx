'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import {
  LogOut,
  Building2,
  ChevronDown,
  Search,
  HelpCircle,
  Sparkles,
  BookOpen,
  FileCode2,
  SlidersHorizontal,
  Check,
  Shield,
} from 'lucide-react';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from './ThemeToggle';
import { CommandPalette } from './CommandPalette';
import { RasanaLogo } from '@/components/ui/RasanaLogo';
import { ROLE_META, RoleName } from '@resana/shared';
import { useToast } from '@/components/ui/Toast';

interface OrgSummary {
  organizationId: string;
  organizationName: string;
  slug: string;
  role: RoleName;
}

export function Navbar() {
  const { data: session } = useSession();
  const seller = session?.user as any;
  const { showToast } = useToast();

  const [showHelpMenu, setShowHelpMenu] = useState(false);
  const [showOrgMenu, setShowOrgMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const [activeOrg, setActiveOrg] = useState<{ id: string; name: string }>({
    id: seller?.organizationId || '',
    name: seller?.organizationName || seller?.storeName || 'سازمان رسانا',
  });
  const [role, setRole] = useState<RoleName>(seller?.role || 'OWNER');
  const [organizations, setOrganizations] = useState<OrgSummary[]>([]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.organization) {
          setActiveOrg(data.organization);
        }
        if (data?.role) {
          setRole(data.role);
        }
        if (Array.isArray(data?.organizations)) {
          setOrganizations(data.organizations);
        }
      })
      .catch(() => {});
  }, []);

  const handleSwitchOrg = async (orgId: string) => {
    setShowOrgMenu(false);
    if (orgId === activeOrg.id) return;
    try {
      const res = await fetch('/api/auth/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: orgId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تغییر سازمان');
      showToast('success', data.message || 'سازمان فعال تغییر یافت.');
      window.location.reload();
    } catch (err: any) {
      showToast('error', err.message || 'خطا در تغییر سازمان');
    }
  };

  const handleReplayTour = () => {
    setShowHelpMenu(false);
    if (typeof window !== 'undefined' && (window as any).__replayResanaTour) {
      (window as any).__replayResanaTour();
    }
  };

  const handleOpenSearch = () => {
    if (typeof window !== 'undefined' && (window as any).__openCommandPalette) {
      (window as any).__openCommandPalette();
    }
  };

  const roleMeta = ROLE_META[role] || ROLE_META.OWNER;

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-secondary/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6 gap-3">
          {/* Brand + Organization Switcher */}
          <div className="flex items-center gap-3">
            <Link href="/overview" className="flex items-center gap-2.5 group">
              <RasanaLogo variant="full" size="sm" className="hidden sm:inline-flex transition-transform group-hover:scale-103" />
              <RasanaLogo variant="mark" size="sm" className="sm:hidden transition-transform group-hover:scale-105" />
            </Link>

            {/* Organization Switcher */}
            <div className="relative ms-1">
              <button
                type="button"
                onClick={() => setShowOrgMenu(!showOrgMenu)}
                className="h-9 px-3 rounded-xl border border-border bg-card hover:border-primary/40 flex items-center gap-2 text-xs font-bold text-foreground transition-colors"
                title="تغییر سازمان فعال"
              >
                <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="max-w-[130px] sm:max-w-[180px] truncate">{activeOrg.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
              </button>

              {showOrgMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowOrgMenu(false)} />
                  <div className="absolute start-0 top-11 z-50 w-64 bg-card border border-border rounded-2xl shadow-2xl p-2 space-y-1 text-start">
                    <div className="px-2.5 py-1.5 text-[10px] font-bold text-muted-foreground border-b border-border">
                      سازمان‌های شما (Multi-Tenant)
                    </div>
                    {organizations.map((org) => {
                      const isCurrent = org.organizationId === activeOrg.id;
                      return (
                        <button
                          key={org.organizationId}
                          type="button"
                          onClick={() => handleSwitchOrg(org.organizationId)}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs transition-colors ${
                            isCurrent
                              ? 'bg-primary/15 text-primary font-bold'
                              : 'hover:bg-secondary text-foreground'
                          }`}
                        >
                          <div className="text-start overflow-hidden">
                            <span className="block truncate">{org.organizationName}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              نقش: {ROLE_META[org.role]?.labelFa || org.role}
                            </span>
                          </div>
                          {isCurrent && <Check className="w-4 h-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                    <Link
                      href="/settings"
                      onClick={() => setShowOrgMenu(false)}
                      className="block text-center text-[11px] font-bold text-primary hover:underline pt-1.5 pb-1 border-t border-border"
                    >
                      تنظیمات سازمان و اعضا
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Search Command Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-sm mx-4">
            <button
              type="button"
              onClick={handleOpenSearch}
              className="w-full h-9 px-3.5 rounded-xl border border-border bg-card/80 text-muted-foreground hover:text-foreground hover:border-primary/40 flex items-center justify-between text-xs transition-colors"
            >
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-muted-foreground" />
                <span>جستجو در صفحات و عملیات...</span>
              </div>
              <span className="text-[10px] font-mono bg-secondary px-1.5 py-0.5 rounded border border-border">
                Ctrl+K
              </span>
            </button>
          </div>

          {/* Right Utilities & User Profile */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenSearch}
              className="md:hidden w-9 h-9 rounded-xl border border-border bg-secondary/60 hover:bg-secondary flex items-center justify-center text-muted-foreground"
              title="جستجو"
            >
              <Search className="w-4 h-4" />
            </button>

            <NotificationBell />
            <ThemeToggle />

            {/* Help Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowHelpMenu(!showHelpMenu)}
                className="w-9 h-9 rounded-xl border border-border bg-secondary/60 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                title="راهنما و مستندات"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              {showHelpMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowHelpMenu(false)} />
                  <div className="absolute end-0 top-11 z-50 w-64 bg-card border border-border rounded-2xl shadow-2xl p-2 space-y-1 text-start text-xs">
                    <Link
                      href="/api-docs"
                      onClick={() => setShowHelpMenu(false)}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-secondary text-foreground font-bold transition-colors"
                    >
                      <FileCode2 className="w-4 h-4 text-primary" />
                      <span>مستندات Swagger / OpenAPI</span>
                    </Link>
                    <Link
                      href="/mock-control"
                      onClick={() => setShowHelpMenu(false)}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-secondary text-foreground font-bold transition-colors"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-primary" />
                      <span>پنل کنترل شبیه‌ساز و آشوب</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleReplayTour}
                      className="w-full flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-secondary text-foreground font-bold transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-accent" />
                      <span>مشاهده مجدد تور راهنما</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 bg-card border border-border hover:border-primary/40 px-2.5 py-1.5 rounded-xl transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-black text-xs">
                  {(seller?.name || 'ک').slice(0, 1)}
                </div>
                <div className="hidden lg:flex flex-col text-start">
                  <span className="text-xs font-bold text-foreground leading-tight max-w-[110px] truncate">
                    {seller?.name || 'کاربر'}
                  </span>
                  <span className="text-[10px] text-primary font-mono leading-tight">
                    {role}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
              </button>

              {showUserMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
                  <div className="absolute end-0 top-12 z-50 w-64 bg-card border border-border rounded-2xl shadow-2xl p-3 space-y-2 text-start text-xs">
                    <div className="pb-2 border-b border-border space-y-1">
                      <p className="font-bold text-foreground">{seller?.name}</p>
                      <p className="text-[11px] text-muted-foreground font-mono truncate">{seller?.email}</p>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${roleMeta.badgeClass}`}
                      >
                        <Shield className="w-3 h-3" />
                        {roleMeta.labelFa}
                      </span>
                    </div>

                    <Link
                      href="/settings"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2 p-2 rounded-xl hover:bg-secondary text-foreground font-semibold"
                    >
                      <BookOpen className="w-4 h-4 text-primary" />
                      <span>تنظیمات سازمان و تیم</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => signOut({ callbackUrl: '/login' })}
                      className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-destructive/15 text-destructive font-bold transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>خروج از حساب کاربری</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <CommandPalette />
    </>
  );
}
