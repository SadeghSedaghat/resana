import { ChannelType, ListingStatus } from '@prisma/client';
import { DEMO_SELLER } from '@resana/shared';

export { DEMO_SELLER };

export const SEED_PRODUCTS = [
  {
    title: 'گوشی موبایل هوشمند مدل Pro Max ظرفیت ۲۵۶ گیگابایت',
    description: 'گوشی هوشمند پرچمدار با صفحه نمایش سوپر اولد ۱۲۰ هرتزی، دوربین سه‌گانه حرفه‌ای ۴۸ مگاپیکسلی، بدنه تیتانیومی مقاوم و باتری با ماندگاری ۲ روزه. مناسب برای عکاسی حرفه‌ای و بازی.',
    basePrice: 58_500_000, // Toman
    categoryId: 'cat-digital',
    images: [
      { key: 'phone-1.jpg', url: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'phone-2.jpg', url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'phone-3.jpg', url: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.DIGIKALA, status: ListingStatus.LIVE, channelListingId: 'DK-10984521', lastSyncedAt: new Date(Date.now() - 3600000) },
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-883711', lastSyncedAt: new Date(Date.now() - 7200000) },
      { channel: ChannelType.DIVAR, status: ListingStatus.LIVE, channelListingId: 'DIV-99234', lastSyncedAt: new Date(Date.now() - 1800000) },
    ],
  },
  {
    title: 'هدفون بی‌سیم دور گوشی نویز کنسلینگ فعال ANC',
    description: 'هدفون بلوتوثی با قابلیت حذف نویز محیطی، کیفیت صدای های-رزولوشن، پدهای مموری فوم ضدتعریق و شارژدهی فوق‌العاده ۴۰ ساعته مداوم. دارای میکروفون دوگانه نویزگیر برای مکالمه شفاف.',
    basePrice: 4_250_000,
    categoryId: 'cat-digital',
    images: [
      { key: 'headphone-1.jpg', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'headphone-2.jpg', url: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'headphone-3.jpg', url: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.DIGIKALA, status: ListingStatus.PENDING_REVIEW, channelListingId: 'DK-2009381', lastSyncedAt: new Date(Date.now() - 30000) },
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-447190', lastSyncedAt: new Date(Date.now() - 3600000) },
      { channel: ChannelType.DIVAR, status: ListingStatus.LIVE, channelListingId: 'DIV-10023', lastSyncedAt: new Date(Date.now() - 14400000) },
    ],
  },
  {
    title: 'دستگاه اسپرسوساز خانگی ۲۰ بار تمام اتوماتیک استیل',
    description: 'دستگاه اسپرسوساز و کاپوچینوساز با پمپ ایتالیایی با فشار بخار ۲۰ بار، بدنه تمام استیل ضدزنگ و نازل بخار پرقدرت برای تهیه فوم شیر خامه‌ای. مخزن آب ۱.۵ لیتری با شستشوی آسان.',
    basePrice: 9_800_000,
    categoryId: 'cat-home',
    images: [
      { key: 'coffee-1.jpg', url: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'coffee-2.jpg', url: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'coffee-3.jpg', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.DIGIKALA, status: ListingStatus.LIVE, channelListingId: 'DK-309112', lastSyncedAt: new Date(Date.now() - 86400000) },
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-551029', lastSyncedAt: new Date(Date.now() - 86400000) },
      { channel: ChannelType.DIVAR, status: ListingStatus.DRAFT, channelListingId: null, lastSyncedAt: null },
    ],
  },
  {
    title: 'ساعت هوشمند مچی ضدآب با نمایشگر AMOLED و حسگر ضربان',
    description: 'ساعت هوشمند با ۱۰۰ حالت ورزشی، ردیابی خواب و سطح اکسیژن خون SpO2، گواهی استاندارد 5ATM ضدآب، بدنه آلیاژ آلومینیوم با بند سیلیکونی ضدحساسیت و واچ‌فیس‌های متنوع.',
    basePrice: 2_950_000,
    categoryId: 'cat-digital',
    images: [
      { key: 'watch-1.jpg', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'watch-2.jpg', url: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
    ],
    listings: [
      {
        channel: ChannelType.DIGIKALA,
        status: ListingStatus.REJECTED,
        channelListingId: 'DK-440192',
        rejectionReason: 'حداقل ۳ تصویر باکیفیت و با پس‌زمینه سفید برای تایید در دیجی‌کالا الزامی است.',
        lastSyncedAt: new Date(Date.now() - 120000),
      },
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-660193', lastSyncedAt: new Date(Date.now() - 172800000) },
      { channel: ChannelType.DIVAR, status: ListingStatus.LIVE, channelListingId: 'DIV-33100', lastSyncedAt: new Date(Date.now() - 7200000) },
    ],
  },
  {
    title: 'ماگ سرامیکی دست‌ساز طرح سنتی فیروزه‌ای میناکاری',
    description: 'ماگ سرامیکی دست‌ساز با نقوش اصیل میناکاری و لعاب سنتی پخته شده در کوره در دمای ۱۱۰۰ درجه. قابل استفاده در ماکروویو و ماشین ظرفشویی، کاملا بهداشتی و بدون سرب.',
    basePrice: 290_000,
    categoryId: 'cat-books',
    images: [
      { key: 'mug-1.jpg', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'mug-2.jpg', url: 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.DIGIKALA, status: ListingStatus.DRAFT, channelListingId: null, lastSyncedAt: null },
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-771120', lastSyncedAt: new Date(Date.now() - 5400000) },
      { channel: ChannelType.DIVAR, status: ListingStatus.LIVE, channelListingId: 'DIV-44091', lastSyncedAt: new Date(Date.now() - 21600000) },
    ],
  },
  {
    title: 'کوله‌پشتی کوهنوردی ارگونومیک ضدآب ۴۵ لیتری',
    description: 'کوله کوهنوردی فوق‌سبک دارای فریم آلومینیومی ارگونومیک، توری تهویه پشت ضدتعریق، کاور باران اختصاصی، بندهای حمایتی سینه و کمر و جیب‌های دسترسی سریع جانبی.',
    basePrice: 1_850_000,
    categoryId: 'cat-sports',
    images: [
      { key: 'backpack-1.jpg', url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'backpack-2.jpg', url: 'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'backpack-3.jpg', url: 'https://images.unsplash.com/photo-1509762774605-f07235a08f1f?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.DIGIKALA, status: ListingStatus.LIVE, channelListingId: 'DK-550992', lastSyncedAt: new Date(Date.now() - 3600000) },
      { channel: ChannelType.BASALAM, status: ListingStatus.QUEUED, channelListingId: null, lastSyncedAt: null },
      { channel: ChannelType.DIVAR, status: ListingStatus.LIVE, channelListingId: 'DIV-55120', lastSyncedAt: new Date(Date.now() - 10800000) },
    ],
  },
  {
    title: 'سرم ویتامین C روشن‌کننده و جوان‌ساز پوست صورت ۳۰ میلی‌لیتر',
    description: 'سرم تغذیه‌کننده غلیظ با ۲۰٪ ویتامین C پایدار، هیالورونیک اسید آبرسان و ویتامین E. محافظت در برابر رادیکال‌های آزاد، کاهش لک‌های پوستی و افزایش شادابی و درخشندگی پوست.',
    basePrice: 620_000,
    categoryId: 'cat-beauty',
    images: [
      { key: 'serum-1.jpg', url: 'https://images.unsplash.com/photo-1608248597359-009139265f97?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'serum-2.jpg', url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'serum-3.jpg', url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.DIGIKALA, status: ListingStatus.LIVE, channelListingId: 'DK-660119', lastSyncedAt: new Date(Date.now() - 7200000) },
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-880912', lastSyncedAt: new Date(Date.now() - 7200000) },
      {
        channel: ChannelType.DIVAR,
        status: ListingStatus.FAILED,
        channelListingId: null,
        lastError: 'خطای ۵۰۳ در اتصال به سرویس دیوار (Service Unavailable) - در انتظار تلاش مجدد خودکار',
        lastSyncedAt: new Date(Date.now() - 60000),
      },
    ],
  },
];
