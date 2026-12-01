import { ChannelType, ListingStatus, OrderStatus, PaymentStatus, ProductStatus } from '@prisma/client';
import { DEMO_SELLER, DEMO_ACCOUNTS } from '@resana/shared';

export { DEMO_SELLER, DEMO_ACCOUNTS };

export const SEED_PRODUCTS = [
  {
    sku: 'RSN-PHN-256',
    title: 'گوشی موبایل هوشمند مدل Pro Max ظرفیت ۲۵۶ گیگابایت',
    description:
      'گوشی هوشمند پرچمدار با صفحه نمایش سوپر اولد ۱۲۰ هرتزی، دوربین سه‌گانه حرفه‌ای ۴۸ مگاپیکسلی، بدنه تیتانیومی مقاوم و باتری با ماندگاری ۲ روزه. مناسب برای عکاسی حرفه‌ای و بازی.',
    basePrice: 58_500_000,
    originalPrice: 62_000_000,
    inventoryQuantity: 14,
    categoryId: 'cat-digital',
    status: ProductStatus.ACTIVE,
    attributes: [
      { name: 'حافظه داخلی', value: '۲۵۶ گیگابایت' },
      { name: 'جنس بدنه', value: 'تیتانیوم' },
      { name: 'گارانتی', value: '۱۸ ماهه شرکتی' },
    ],
    images: [
      { key: 'phone-1.jpg', url: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'phone-2.jpg', url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'phone-3.jpg', url: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-883711', lastSyncedAt: new Date(Date.now() - 7200000) },
    ],
  },
  {
    sku: 'RSN-AUD-ANC',
    title: 'هدفون بی‌سیم دور گوشی نویز کنسلینگ فعال ANC',
    description:
      'هدفون بلوتوثی با قابلیت حذف نویز محیطی، کیفیت صدای های-رزولوشن، پدهای مموری فوم ضدتعریق و شارژدهی فوق‌العاده ۴۰ ساعته مداوم. دارای میکروفون دوگانه نویزگیر برای مکالمه شفاف.',
    basePrice: 4_250_000,
    originalPrice: 4_800_000,
    inventoryQuantity: 28,
    categoryId: 'cat-digital',
    status: ProductStatus.ACTIVE,
    attributes: [
      { name: 'اتصال', value: 'بلوتوث ۵.۳' },
      { name: 'شارژدهی', value: '۴۰ ساعت' },
    ],
    images: [
      { key: 'headphone-1.jpg', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'headphone-2.jpg', url: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'headphone-3.jpg', url: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-447190', lastSyncedAt: new Date(Date.now() - 3600000) },
    ],
  },
  {
    sku: 'RSN-ESP-20B',
    title: 'دستگاه اسپرسوساز خانگی ۲۰ بار تمام اتوماتیک استیل',
    description:
      'دستگاه اسپرسوساز و کاپوچینوساز با پمپ ایتالیایی با فشار بخار ۲۰ بار، بدنه تمام استیل ضدزنگ و نازل بخار پرقدرت برای تهیه فوم شیر خامه‌ای. مخزن آب ۱.۵ لیتری با شستشوی آسان.',
    basePrice: 9_800_000,
    originalPrice: 10_500_000,
    inventoryQuantity: 6,
    categoryId: 'cat-home',
    status: ProductStatus.ACTIVE,
    attributes: [
      { name: 'فشار بخار', value: '۲۰ بار' },
      { name: 'ظرفیت مخزن', value: '۱.۵ لیتر' },
    ],
    images: [
      { key: 'coffee-1.jpg', url: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'coffee-2.jpg', url: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'coffee-3.jpg', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-551029', lastSyncedAt: new Date(Date.now() - 86400000) },
    ],
  },
  {
    sku: 'RSN-WTC-AMO',
    title: 'ساعت هوشمند مچی ضدآب با نمایشگر AMOLED و حسگر ضربان',
    description:
      'ساعت هوشمند با ۱۰۰ حالت ورزشی، ردیابی خواب و سطح اکسیژن خون SpO2، گواهی استاندارد 5ATM ضدآب، بدنه آلیاژ آلومینیوم با بند سیلیکونی ضدحساسیت و واچ‌فیس‌های متنوع.',
    basePrice: 2_950_000,
    originalPrice: null,
    inventoryQuantity: 19,
    categoryId: 'cat-digital',
    status: ProductStatus.ACTIVE,
    attributes: [
      { name: 'نمایشگر', value: 'AMOLED 1.43 اینچ' },
      { name: 'مقاومت آب', value: '5ATM' },
    ],
    images: [
      { key: 'watch-1.jpg', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'watch-2.jpg', url: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-660193', lastSyncedAt: new Date(Date.now() - 172800000) },
    ],
  },
  {
    sku: 'RSN-MUG-MINA',
    title: 'ماگ سرامیکی دست‌ساز طرح سنتی فیروزه‌ای میناکاری',
    description:
      'ماگ سرامیکی دست‌ساز با نقوش اصیل میناکاری و لعاب سنتی پخته شده در کوره در دمای ۱۱۰۰ درجه. قابل استفاده در ماکروویو و ماشین ظرفشویی، کاملا بهداشتی و بدون سرب.',
    basePrice: 290_000,
    originalPrice: 350_000,
    inventoryQuantity: 45,
    categoryId: 'cat-books',
    status: ProductStatus.ACTIVE,
    attributes: [
      { name: 'جنس', value: 'سرامیک دست‌ساز' },
      { name: 'حجم', value: '۳۵۰ میلی‌لیتر' },
    ],
    images: [
      { key: 'mug-1.jpg', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'mug-2.jpg', url: 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-771120', lastSyncedAt: new Date(Date.now() - 5400000) },
    ],
  },
  {
    sku: 'RSN-BAG-45L',
    title: 'کوله‌پشتی کوهنوردی ارگونومیک ضدآب ۴۵ لیتری',
    description:
      'کوله کوهنوردی فوق‌سبک دارای فریم آلومینیومی ارگونومیک، توری تهویه پشت ضدتعریق، کاور باران اختصاصی، بندهای حمایتی سینه و کمر و جیب‌های دسترسی سریع جانبی.',
    basePrice: 1_850_000,
    originalPrice: null,
    inventoryQuantity: 3,
    categoryId: 'cat-sports',
    status: ProductStatus.ACTIVE,
    attributes: [
      { name: 'ظرفیت', value: '۴۵ لیتر' },
      { name: 'ضدآب', value: 'بله (همراه کاور باران)' },
    ],
    images: [
      { key: 'backpack-1.jpg', url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'backpack-2.jpg', url: 'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'backpack-3.jpg', url: 'https://images.unsplash.com/photo-1509762774605-f07235a08f1f?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.BASALAM, status: ListingStatus.QUEUED, channelListingId: null, lastSyncedAt: null },
    ],
  },
  {
    sku: 'RSN-SRM-VTC',
    title: 'سرم ویتامین C روشن‌کننده و جوان‌ساز پوست صورت ۳۰ میلی‌لیتر',
    description:
      'سرم تغذیه‌کننده غلیظ با ۲۰٪ ویتامین C پایدار، هیالورونیک اسید آبرسان و ویتامین E. محافظت در برابر رادیکال‌های آزاد، کاهش لک‌های پوستی و افزایش شادابی و درخشندگی پوست.',
    basePrice: 620_000,
    originalPrice: 720_000,
    inventoryQuantity: 0,
    categoryId: 'cat-beauty',
    status: ProductStatus.OUT_OF_STOCK,
    attributes: [
      { name: 'حجم', value: '۳۰ میلی‌لیتر' },
      { name: 'نوع پوست', value: 'مناسب انواع پوست' },
    ],
    images: [
      { key: 'serum-1.jpg', url: 'https://images.unsplash.com/photo-1608248597359-009139265f97?w=800&auto=format&fit=crop&q=60', order: 0, isPrimary: true },
      { key: 'serum-2.jpg', url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&auto=format&fit=crop&q=60', order: 1, isPrimary: false },
      { key: 'serum-3.jpg', url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=60', order: 2, isPrimary: false },
    ],
    listings: [
      { channel: ChannelType.BASALAM, status: ListingStatus.LIVE, channelListingId: 'BS-880912', lastSyncedAt: new Date(Date.now() - 7200000) },
    ],
  },
];

export const SEED_ORDERS = [
  {
    orderNumber: 'RSN-1404-1001',
    sourceProvider: ChannelType.BASALAM,
    externalOrderId: 'BS-ORD-99412',
    status: OrderStatus.DELIVERED,
    paymentStatus: PaymentStatus.PAID,
    shippingMethod: 'پست پیشتاز',
    trackingCode: '19845000283719283',
    customerName: 'علیرضا محمدی',
    customerPhone: '09123456789',
    customerCity: 'تهران',
    shippingAddress: 'تهران، خیابان ولیعصر، بالاتر از پارک ساعی، پلاک ۴۱۲، واحد ۳',
    daysAgo: 6,
    items: [
      { sku: 'RSN-AUD-ANC', title: 'هدفون بی‌سیم دور گوشی نویز کنسلینگ فعال ANC', quantity: 1, unitPrice: 4_250_000 },
      { sku: 'RSN-MUG-MINA', title: 'ماگ سرامیکی دست‌ساز طرح سنتی فیروزه‌ای میناکاری', quantity: 2, unitPrice: 290_000 },
    ],
  },
  {
    orderNumber: 'RSN-1404-1004',
    sourceProvider: ChannelType.BASALAM,
    externalOrderId: 'BS-ORD-99508',
    status: OrderStatus.CONFIRMED,
    paymentStatus: PaymentStatus.PAID,
    shippingMethod: 'پست پیشتاز',
    trackingCode: null,
    customerName: 'زهرا نوروزی',
    customerPhone: '09151112233',
    customerCity: 'مشهد',
    shippingAddress: 'مشهد، بلوار وکیل‌آباد، نبش هاشمیه ۱۴، پلاک ۲۲',
    daysAgo: 2,
    items: [
      { sku: 'RSN-BAG-45L', title: 'کوله‌پشتی کوهنوردی ارگونومیک ضدآب ۴۵ لیتری', quantity: 1, unitPrice: 1_850_000 },
      { sku: 'RSN-SRM-VTC', title: 'سرم ویتامین C روشن‌کننده و جوان‌ساز پوست صورت ۳۰ میلی‌لیتر', quantity: 2, unitPrice: 620_000 },
    ],
  },
  {
    orderNumber: 'RSN-1404-1006',
    sourceProvider: ChannelType.BASALAM,
    externalOrderId: 'BS-ORD-99102',
    status: OrderStatus.CANCELLED,
    paymentStatus: PaymentStatus.REFUNDED,
    shippingMethod: 'پست پیشتاز',
    trackingCode: null,
    customerName: 'نازنین احمدی',
    customerPhone: '09194445566',
    customerCity: 'تبریز',
    shippingAddress: 'تبریز، ولیعصر، فلکه همافر، پلاک ۱۴',
    daysAgo: 10,
    items: [
      { sku: 'RSN-MUG-MINA', title: 'ماگ سرامیکی دست‌ساز طرح سنتی فیروزه‌ای میناکاری', quantity: 3, unitPrice: 290_000 },
    ],
  },
];
