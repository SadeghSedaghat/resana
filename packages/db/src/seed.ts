import { prisma } from './client';
import { hashPassword } from './auth';
import { encryptCredentials, DEMO_SELLER } from '@resana/shared';
import { globalMemoryStore } from './dal/memory';
import { ChannelType, ListingStatus, ProductStatus, SyncJobType, SyncJobStatus, LogLevel } from '@prisma/client';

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

export async function seedMemory() {
  const sellerId = 'seller-demo-uuid-1';
  const passwordHash = await hashPassword(DEMO_SELLER.password);

  globalMemoryStore.sellers.set(sellerId, {
    id: sellerId,
    email: DEMO_SELLER.email,
    passwordHash,
    name: DEMO_SELLER.name,
    storeName: DEMO_SELLER.storeName,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Connect channels
  for (const channel of [ChannelType.DIGIKALA, ChannelType.BASALAM, ChannelType.DIVAR]) {
    const key = `${sellerId}:${channel}`;
    globalMemoryStore.accounts.set(key, {
      id: `acc-${channel.toLowerCase()}`,
      sellerId,
      channel,
      encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-key-${channel}`, active: true })),
      status: 'CONNECTED',
      connectedAt: new Date(Date.now() - 86400000 * 30),
      updatedAt: new Date(),
    });
  }

  // Add products
  for (const item of SEED_PRODUCTS) {
    const prodId = `prod-${item.categoryId}-${Math.random().toString(36).substring(2, 7)}`;
    const prodRecord = {
      id: prodId,
      sellerId,
      title: item.title,
      description: item.description,
      basePrice: item.basePrice,
      categoryId: item.categoryId,
      status: ProductStatus.ACTIVE,
      createdAt: new Date(Date.now() - Math.floor(Math.random() * 86400000 * 10)),
      updatedAt: new Date(),
    };
    globalMemoryStore.products.set(prodId, prodRecord);

    const images = item.images.map((img, idx) => ({
      id: `img-${prodId}-${idx}`,
      productId: prodId,
      key: img.key,
      url: img.url,
      order: img.order,
      isPrimary: img.isPrimary,
    }));
    globalMemoryStore.images.set(prodId, images);

    for (const listing of item.listings) {
      const listKey = `${prodId}:${listing.channel}`;
      const listingId = `listing-${prodId}-${listing.channel.toLowerCase()}`;
      const listRecord = {
        id: listingId,
        productId: prodId,
        channel: listing.channel,
        channelListingId: listing.channelListingId,
        status: listing.status,
        lastSyncedAt: listing.lastSyncedAt,
        lastError: (listing as any).lastError || null,
        rejectionReason: (listing as any).rejectionReason || null,
        expiresAt: listing.channel === ChannelType.DIVAR ? new Date(Date.now() + 86400000 * 25) : null,
        createdAt: new Date(Date.now() - 86400000 * 5),
        updatedAt: new Date(),
      };
      globalMemoryStore.listings.set(listKey, listRecord);
      globalMemoryStore.listings.set(listingId, listRecord);

      // Add a realistic log
      globalMemoryStore.logs.push({
        id: `log-${listingId}-1`,
        jobId: null,
        listingId,
        level: listing.status === ListingStatus.REJECTED || listing.status === ListingStatus.FAILED ? LogLevel.ERROR : LogLevel.INFO,
        message: listing.status === ListingStatus.LIVE
          ? `محصول با موفقیت در ${listing.channel} منتشر شد.`
          : listing.status === ListingStatus.PENDING_REVIEW
          ? `محصول برای بازبینی ناظران ${listing.channel} ارسال شد.`
          : (listing as any).rejectionReason || (listing as any).lastError || `وضعیت: ${listing.status}`,
        meta: JSON.stringify({ price: item.basePrice }),
        createdAt: listing.lastSyncedAt || new Date(),
      });
    }
  }

  console.log('✅ In-memory data seeded successfully.');
}

export async function seedPrisma() {
  console.log('🌱 Seeding PostgreSQL database via Prisma...');

  const passwordHash = await hashPassword(DEMO_SELLER.password);

  const seller = await prisma.seller.upsert({
    where: { email: DEMO_SELLER.email },
    update: {
      passwordHash,
      name: DEMO_SELLER.name,
      storeName: DEMO_SELLER.storeName,
    },
    create: {
      email: DEMO_SELLER.email,
      passwordHash,
      name: DEMO_SELLER.name,
      storeName: DEMO_SELLER.storeName,
    },
  });

  // Connect Channels
  for (const channel of [ChannelType.DIGIKALA, ChannelType.BASALAM, ChannelType.DIVAR]) {
    await prisma.channelAccount.upsert({
      where: {
        sellerId_channel: {
          sellerId: seller.id,
          channel,
        },
      },
      update: {
        status: 'CONNECTED',
        encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-key-${channel}`, token: 'simulated-token-xyz' })),
      },
      create: {
        sellerId: seller.id,
        channel,
        status: 'CONNECTED',
        encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-key-${channel}`, token: 'simulated-token-xyz' })),
      },
    });
  }

  // Create Products
  for (const item of SEED_PRODUCTS) {
    const existing = await prisma.product.findFirst({
      where: { sellerId: seller.id, title: item.title },
    });

    const product = existing
      ? await prisma.product.update({
          where: { id: existing.id },
          data: {
            description: item.description,
            basePrice: item.basePrice,
            categoryId: item.categoryId,
          },
        })
      : await prisma.product.create({
          data: {
            sellerId: seller.id,
            title: item.title,
            description: item.description,
            basePrice: item.basePrice,
            categoryId: item.categoryId,
            status: ProductStatus.ACTIVE,
            images: {
              create: item.images,
            },
          },
        });

    for (const listing of item.listings) {
      const dbListing = await prisma.channelListing.upsert({
        where: {
          productId_channel: {
            productId: product.id,
            channel: listing.channel,
          },
        },
        update: {
          channelListingId: listing.channelListingId,
          status: listing.status,
          lastSyncedAt: listing.lastSyncedAt,
          lastError: (listing as any).lastError || null,
          rejectionReason: (listing as any).rejectionReason || null,
          expiresAt: listing.channel === ChannelType.DIVAR ? new Date(Date.now() + 86400000 * 25) : null,
        },
        create: {
          productId: product.id,
          channel: listing.channel,
          channelListingId: listing.channelListingId,
          status: listing.status,
          lastSyncedAt: listing.lastSyncedAt,
          lastError: (listing as any).lastError || null,
          rejectionReason: (listing as any).rejectionReason || null,
          expiresAt: listing.channel === ChannelType.DIVAR ? new Date(Date.now() + 86400000 * 25) : null,
        },
      });

      await prisma.syncLog.create({
        data: {
          listingId: dbListing.id,
          level: listing.status === ListingStatus.REJECTED || listing.status === ListingStatus.FAILED ? LogLevel.ERROR : LogLevel.INFO,
          message: listing.status === ListingStatus.LIVE
            ? `محصول با موفقیت در ${listing.channel} منتشر شد.`
            : listing.status === ListingStatus.PENDING_REVIEW
            ? `محصول برای بازبینی ناظران ${listing.channel} ارسال شد.`
            : (listing as any).rejectionReason || (listing as any).lastError || `وضعیت: ${listing.status}`,
          meta: JSON.stringify({ price: item.basePrice }),
          createdAt: listing.lastSyncedAt || new Date(),
        },
      });
    }
  }

  console.log(`✅ Seed finished: Demo seller ready (${DEMO_SELLER.email})`);
}

async function main() {
  try {
    await seedPrisma();
  } catch (err: any) {
    console.warn('PostgreSQL database not reachable, seeding memory store:', err.message);
    await seedMemory();
  }
}

if (process.argv[1]?.includes('seed')) {
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
