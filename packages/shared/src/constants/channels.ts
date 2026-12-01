export type ChannelType = 'DIGIKALA' | 'BASALAM' | 'DIVAR' | 'MANUAL';

export interface ChannelMeta {
  id: ChannelType;
  nameFa: string;
  nameEn: string;
  taglineFa: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  isSimulated: boolean;
  simulationLabelFa: string;
  currency: 'RIAL' | 'TOMAN';
  maxTitleLength: number;
  minImages: number;
  maxImages: number;
  features: string[];
}

export const CHANNELS: Record<ChannelType, ChannelMeta> = {
  BASALAM: {
    id: 'BASALAM',
    nameFa: 'باسلام',
    nameEn: 'Basalam',
    taglineFa: 'بازار اجتماعی آنلاین محصولات خانگی، محلی و تخصصی',
    color: '#ff6600',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-400',
    isSimulated: true,
    simulationLabelFa: 'Demo / Mock Integration',
    currency: 'TOMAN',
    maxTitleLength: 120,
    minImages: 1,
    maxImages: 10,
    features: ['تایید آنی و بدون وقفه', 'محاسبه مستقیم بر حسب تومان', 'واکشی سفارشات شبیه‌سازی‌شده'],
  },
  DIVAR: {
    id: 'DIVAR',
    nameFa: 'دیوار',
    nameEn: 'Divar',
    taglineFa: 'پایگاه آگهی و خرید و فروش بی‌واسطه آنلاین',
    color: '#f43f5e',
    badgeBg: 'bg-rose-500/15',
    badgeText: 'text-rose-400',
    isSimulated: true,
    simulationLabelFa: 'Demo / Mock Integration',
    currency: 'TOMAN',
    maxTitleLength: 70,
    minImages: 1,
    maxImages: 5,
    features: ['انقضای خودکار ۳۰ روزه', 'سقف عنوان ۷۰ کاراکتر', 'بررسی محدوده مجاز قیمت'],
  },
  DIGIKALA: {
    id: 'DIGIKALA',
    nameFa: 'دیجی‌کالا',
    nameEn: 'Digikala',
    taglineFa: 'بزرگترین فروشگاه اینترنتی ایران (آداپتور شبیه‌سازی‌شده)',
    color: '#ef4056',
    badgeBg: 'bg-red-500/15',
    badgeText: 'text-red-400',
    isSimulated: true,
    simulationLabelFa: 'Demo / Mock Integration',
    currency: 'RIAL',
    maxTitleLength: 100,
    minImages: 3,
    maxImages: 10,
    features: ['بررسی محتوایی صف ناظر', 'تبدیل خودکار تومان به ریال', 'بررسی کلمات ممنوعه'],
  },
  MANUAL: {
    id: 'MANUAL',
    nameFa: 'فروشگاه اختصاصی (دستی)',
    nameEn: 'Manual Store',
    taglineFa: 'مدیریت مستقیم کاتالوگ و سفارشات بدون وابستگی به API خارجی',
    color: '#00D4FF',
    badgeBg: 'bg-cyan-500/15',
    badgeText: 'text-cyan-400',
    isSimulated: false,
    simulationLabelFa: 'Local Manual Store',
    currency: 'TOMAN',
    maxTitleLength: 200,
    minImages: 1,
    maxImages: 10,
    features: ['ثبت آنی در کاتالوگ داخلی', 'بدون محدودیت نرخ درخواست خارجی', 'پشتیبانی کامل از سفارشات دستی'],
  },
};

export const ALL_CHANNELS: ChannelType[] = ['BASALAM'];

export const FORBIDDEN_WORDS = [
  'ارجینال',
  'اورجینال',
  'گارانتی غیررسمی',
  'فیک',
  'کپی',
  'تلفن تماس',
  'شماره تماس',
  'ارسال رایگان بدون واسطه',
  'قاچاق',
];
