export type RoleName = 'OWNER' | 'ADMIN' | 'OPERATOR' | 'VIEWER';

export type PermissionCode =
  | 'products:read'
  | 'products:write'
  | 'products:delete'
  | 'products:import'
  | 'products:export'
  | 'orders:read'
  | 'orders:write'
  | 'integrations:read'
  | 'integrations:manage'
  | 'integrations:sync'
  | 'sync:read'
  | 'sync:retry'
  | 'sync:cancel'
  | 'ai:use'
  | 'analytics:read'
  | 'analytics:export'
  | 'activity:read'
  | 'org:read'
  | 'org:manage'
  | 'members:manage';

export const ALL_PERMISSIONS: PermissionCode[] = [
  'products:read',
  'products:write',
  'products:delete',
  'products:import',
  'products:export',
  'orders:read',
  'orders:write',
  'integrations:read',
  'integrations:manage',
  'integrations:sync',
  'sync:read',
  'sync:retry',
  'sync:cancel',
  'ai:use',
  'analytics:read',
  'analytics:export',
  'activity:read',
  'org:read',
  'org:manage',
  'members:manage',
];

export const ROLE_PERMISSIONS: Record<RoleName, PermissionCode[]> = {
  OWNER: [...ALL_PERMISSIONS],
  ADMIN: [
    'products:read',
    'products:write',
    'products:delete',
    'products:import',
    'products:export',
    'orders:read',
    'orders:write',
    'integrations:read',
    'integrations:manage',
    'integrations:sync',
    'sync:read',
    'sync:retry',
    'sync:cancel',
    'ai:use',
    'analytics:read',
    'analytics:export',
    'activity:read',
    'org:read',
    'members:manage',
  ],
  OPERATOR: [
    'products:read',
    'products:write',
    'products:import',
    'products:export',
    'orders:read',
    'orders:write',
    'integrations:read',
    'integrations:sync',
    'sync:read',
    'sync:retry',
    'ai:use',
    'analytics:read',
    'activity:read',
    'org:read',
  ],
  VIEWER: [
    'products:read',
    'orders:read',
    'integrations:read',
    'sync:read',
    'analytics:read',
    'activity:read',
    'org:read',
  ],
};

export const ROLE_META: Record<
  RoleName,
  { labelFa: string; labelEn: string; descriptionFa: string; badgeClass: string }
> = {
  OWNER: {
    labelFa: 'مالک سازمان',
    labelEn: 'Owner',
    descriptionFa: 'دسترسی کامل به تمام منابع، تنظیمات سازمان و مدیریت اعضا',
    badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  },
  ADMIN: {
    labelFa: 'مدیر',
    labelEn: 'Admin',
    descriptionFa: 'مدیریت کامل محصولات، سفارشات، اتصالات و اعضای غیرمالک',
    badgeClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
  },
  OPERATOR: {
    labelFa: 'اپراتور عملیات',
    labelEn: 'Operator',
    descriptionFa: 'ویرایش محصولات، مدیریت سفارشات، اجرای همگام‌سازی و دستیار هوش مصنوعی',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  VIEWER: {
    labelFa: 'ناظر (فقط خواندنی)',
    labelEn: 'Viewer',
    descriptionFa: 'مشاهده داشبورد، محصولات، سفارشات و گزارش‌ها بدون دسترسی تغییر',
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  },
};

export function hasPermission(role: RoleName | string | undefined, permission: PermissionCode): boolean {
  if (!role) return false;
  const normalized = role.toUpperCase() as RoleName;
  const perms = ROLE_PERMISSIONS[normalized];
  if (!perms) return false;
  return perms.includes(permission);
}

export function getPermissionsForRole(role: RoleName | string): PermissionCode[] {
  const normalized = role.toUpperCase() as RoleName;
  return ROLE_PERMISSIONS[normalized] || [];
}
