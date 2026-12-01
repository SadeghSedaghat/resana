export const DEMO_SELLER = {
  email: 'demo@rasana.local',
  password: 'RasanaDemo@2025!',
  name: 'رضا صادقی',
  storeName: 'فروشگاه الکترونیک رسانا',
};

export const DEMO_ACCOUNTS = {
  OWNER: {
    id: 'seller-demo-uuid-1',
    email: 'demo@rasana.local',
    password: 'RasanaDemo@2025!',
    name: 'رضا صادقی',
    role: 'OWNER' as const,
    organizationId: 'org-rasana-main',
    organizationName: 'فروشگاه الکترونیک رسانا',
  },
  OPERATOR: {
    id: 'user-operator-uuid-1',
    email: 'operator@rasana.local',
    password: 'RasanaOp@2025!',
    name: 'سارا محمدی',
    role: 'OPERATOR' as const,
    organizationId: 'org-rasana-main',
    organizationName: 'فروشگاه الکترونیک رسانا',
  },
  OTHER_TENANT: {
    id: 'seller-other-uuid-2',
    email: 'other@rasana.local',
    password: 'RasanaOther@2025!',
    name: 'مهدی کریمی',
    role: 'OWNER' as const,
    organizationId: 'org-pars-digital',
    organizationName: 'فروشگاه دیجیتال پارس',
  },
};
