export type ChannelType = 'DIGIKALA' | 'BASALAM' | 'DIVAR';

export interface ChannelMeta {
  id: ChannelType;
  nameFa: string;
  nameEn: string;
  taglineFa: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  isSimulated: boolean;
  currency: 'RIAL' | 'TOMAN';
  maxTitleLength: number;
  minImages: number;
  maxImages: number;
  features: string[];
}

export const CHANNELS: Record<ChannelType, ChannelMeta> = {
  DIGIKALA: {
    id: 'DIGIKALA',
    nameFa: 'دیجی‌کالا',
    nameEn: 'Digikala',
    taglineFa: 'بزرگترین فروشگاه اینترنتی ایران',
    color: '#ef4056',
    badgeBg: 'bg-red-500/10 dark:bg-red-500/20',
    badgeText: 'text-red-600 dark:text-red-400',
    isSimulated: true,
    currency: 'RIAL',
    maxTitleLength: 100,
    minImages: 3,
    maxImages: 10,
    features: ['بررسی محتوایی ۵ تا ۱۵ ثانیه‌ای', 'تبدیل خودکار قیمت به ریال', 'بررسی کلمات ممنوعه'],
  },
  BASALAM: {
    id: 'BASALAM',
    nameFa: 'باسلام',
    nameEn: 'Basalam',
    taglineFa: 'بازار اجتماعی آنلاین محصولات خانگی و بومی',
    color: '#ff6600',
    badgeBg: 'bg-amber-500/10 dark:bg-amber-500/20',
    badgeText: 'text-amber-600 dark:text-amber-400',
    isSimulated: true,
    currency: 'TOMAN',
    maxTitleLength: 120,
    minImages: 1,
    maxImages: 10,
    features: ['تایید آنی و بدون وقفه', 'محاسبه مستقیم بر حسب تومان', 'پشتیبانی تا ۱۰ تصویر'],
  },
  DIVAR: {
    id: 'DIVAR',
    nameFa: 'دیوار',
    nameEn: 'Divar',
    taglineFa: 'پایگاه خرید و فروش بی‌واسطه و آگهی آنلاین',
    color: '#a62626',
    badgeBg: 'bg-rose-500/10 dark:bg-rose-500/20',
    badgeText: 'text-rose-600 dark:text-rose-400',
    isSimulated: true,
    currency: 'TOMAN',
    maxTitleLength: 70,
    minImages: 1,
    maxImages: 5,
    features: ['انقضای خودکار ۳۰ روزه', 'محدودیت سقف عنوان ۷۰ کاراکتر', 'بررسی محدوده مجاز قیمت'],
  },
};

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
