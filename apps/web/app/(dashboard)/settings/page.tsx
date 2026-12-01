'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Settings,
  Users,
  Shield,
  Save,
  UserPlus,
  Trash2,
  FileCode2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { ROLE_META, RoleName } from '@resana/shared';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';

export default function SettingsPage() {
  const { showToast } = useToast();
  const [org, setOrg] = useState<any>(null);
  const [role, setRole] = useState<RoleName>('OPERATOR');
  const [members, setMembers] = useState<any[]>([]);
  const [orgName, setOrgName] = useState('');
  const [syncInterval, setSyncInterval] = useState(30);
  const [savingOrg, setSavingOrg] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<RoleName>('OPERATOR');
  const [addingMember, setAddingMember] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const [orgRes, memRes] = await Promise.all([
        fetch('/api/org').then((r) => r.json()),
        fetch('/api/org/members').then((r) => r.json()),
      ]);
      if (orgRes?.organization) {
        setOrg(orgRes.organization);
        setOrgName(orgRes.organization.name);
        setSyncInterval(orgRes.organization.syncIntervalMinutes || 30);
      }
      if (orgRes?.role) setRole(orgRes.role);
      if (memRes?.members) setMembers(memRes.members);
    } catch {}
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      const res = await fetch('/api/org', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: orgName, syncIntervalMinutes: syncInterval }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در ذخیره تنظیمات');
      showToast('success', 'تنظیمات سازمان ذخیره شد.');
      await loadSettings();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setSavingOrg(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingMember(true);
    try {
      const res = await fetch('/api/org/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail, name: newName, role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در افزودن عضو');
      showToast('success', 'عضو جدید به سازمان اضافه شد.');
      setNewEmail('');
      setNewName('');
      await loadSettings();
    } catch (err: any) {
      showToast('error', err.message);
    } finally {
      setAddingMember(false);
    }
  };

  const handleRoleChange = async (memberId: string, nextRole: RoleName) => {
    try {
      const res = await fetch(`/api/org/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast('success', 'نقش عضو تغییر یافت.');
      await loadSettings();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      const res = await fetch(`/api/org/members/${memberId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast('info', 'عضو از سازمان حذف شد.');
      await loadSettings();
    } catch (err: any) {
      showToast('error', err.message);
    }
  };

  const canManageOrg = role === 'OWNER';
  const canManageMembers = role === 'OWNER' || role === 'ADMIN';

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-start pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2">
            <Settings className="w-6 h-6 text-primary" />
            <span>تنظیمات فروشگاه و همکاران</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            تنظیم نام فروشگاه، زمان به‌روزرسانی خودکار و مدیریت همکاران
          </p>
        </div>

        <Link
          href="/api-docs"
          className="h-10 px-4 rounded-xl border border-border bg-card hover:border-primary/40 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <FileCode2 className="w-4 h-4 text-primary" />
          <span>مستندات Swagger API</span>
        </Link>
      </div>

      {/* Organization Form */}
      <form onSubmit={handleSaveOrg} className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-sm font-extrabold text-foreground">مشخصات سازمان و زمان‌بندی همگام‌سازی</h2>
          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${ROLE_META[role]?.badgeClass || ''}`}>
            نقش شما: {ROLE_META[role]?.labelFa || role}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">نام سازمان / فروشگاه</label>
            <input
              type="text"
              disabled={!canManageOrg}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs disabled:opacity-60"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">بازه زمان‌بندی همگام‌سازی خودکار (دقیقه)</label>
            <input
              type="number"
              min={5}
              max={1440}
              disabled={!canManageOrg}
              value={syncInterval}
              onChange={(e) => setSyncInterval(Number(e.target.value) || 30)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-secondary text-xs font-mono disabled:opacity-60"
            />
          </div>
        </div>

        {canManageOrg && (
          <button
            type="submit"
            disabled={savingOrg}
            className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5"
          >
            {savingOrg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>ذخیره تنظیمات سازمان</span>
          </button>
        )}
      </form>

      {/* Members & RBAC */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
        <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2 border-b border-border pb-3">
          <Users className="w-4 h-4 text-primary" />
          <span>اعضای تیم و کنترل دسترسی مبتنی بر نقش (RBAC)</span>
        </h2>

        {canManageMembers && (
          <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-secondary/50 p-4 rounded-xl border border-border">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="نام عضو"
              className="h-10 px-3 rounded-xl border border-border bg-card text-xs"
            />
            <input
              type="email"
              dir="ltr"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="member@rasana.local"
              className="h-10 px-3 rounded-xl border border-border bg-card text-xs"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as RoleName)}
              className="h-10 px-3 rounded-xl border border-border bg-card text-xs font-bold"
            >
              <option value="ADMIN">Admin (مدیر)</option>
              <option value="OPERATOR">Operator (اپراتور)</option>
            </select>
            <button
              type="submit"
              disabled={addingMember}
              className="h-10 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>افزودن عضو</span>
            </button>
          </form>
        )}

        <div className="space-y-2.5">
          {members.map((m) => (
            <div key={m.id} className="p-3.5 rounded-xl bg-secondary/40 border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-foreground block">{m.user.name}</span>
                <span className="text-[11px] font-mono text-muted-foreground">{m.user.email}</span>
              </div>

              <div className="flex items-center gap-2">
                {canManageMembers && m.role !== 'OWNER' ? (
                  <>
                    <select
                      value={m.role}
                      onChange={(e) => handleRoleChange(m.id, e.target.value as RoleName)}
                      className="h-8 px-2 rounded-lg border border-border bg-card text-xs font-bold"
                    >
                      <option value="ADMIN">Admin</option>
                      <option value="OPERATOR">Operator</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                      title="حذف عضو"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${ROLE_META[m.role as RoleName]?.badgeClass || ''}`}>
                    <Shield className="w-3 h-3" />
                    {ROLE_META[m.role as RoleName]?.labelFa || m.role}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reset Demo Flow Section */}
      <div className="bg-card border border-rose-500/30 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-black text-foreground flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-rose-400" />
            <span>بازنشانی کامل و شروع مجدد از صفر</span>
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            تمام کالاها، سفارش‌ها و اتصال باسلام پاک می‌شوند تا فرآیند اتصال، ثبت کالا و انتشار در باسلام را از ابتدا تست کنید.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowResetConfirm(true)}
          className="h-10 px-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 hover:bg-rose-500/25 text-xs font-bold inline-flex items-center gap-2 shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>شروع مجدد از صفر</span>
        </button>
      </div>

      <ConfirmDialog
        open={showResetConfirm}
        title="شروع مجدد فروشگاه از صفر"
        description="با تایید این عملیات، تمام کالاها، سفارش‌ها و اتصال باسلام پاک می‌شوند تا کل مسیر از مرحله اول آغاز شود."
        confirmLabel="بله، ریست کن"
        loading={resetting}
        onConfirm={async () => {
          setResetting(true);
          try {
            const res = await fetch('/api/demo/reset', { method: 'POST' });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'خطا در ریست');
            showToast('success', json.message);
            setShowResetConfirm(false);
          } catch (err: any) {
            showToast('error', err.message || 'خطا در بازنشانی');
          } finally {
            setResetting(false);
          }
        }}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
}
