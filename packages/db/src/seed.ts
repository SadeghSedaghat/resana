import { prisma } from './client';
import { hashPassword } from './auth';
import { encryptCredentials } from '@resana/shared';
import { globalMemoryStore } from './dal/memory';
import { ChannelType, ProductStatus, ListingStatus, SyncJobType, SyncJobStatus, LogLevel } from '@prisma/client';
import { DEMO_SELLER, SEED_PRODUCTS } from './seed-data';

export { DEMO_SELLER, SEED_PRODUCTS };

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

export async function seedDemoForSeller(sellerId: string) {
  // Connect channels for this seller
  for (const channel of [ChannelType.DIGIKALA, ChannelType.BASALAM, ChannelType.DIVAR]) {
    const key = `${sellerId}:${channel}`;
    globalMemoryStore.accounts.set(key, {
      id: `acc-${sellerId}-${channel.toLowerCase()}`,
      sellerId,
      channel,
      encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-key-${channel}`, active: true })),
      status: 'CONNECTED',
      connectedAt: new Date(Date.now() - 86400000 * 30),
      updatedAt: new Date(),
    });
  }

  // Add 7 seed products for this seller
  for (let i = 0; i < SEED_PRODUCTS.length; i++) {
    const item = SEED_PRODUCTS[i];
    const prodId = `prod-${sellerId}-${i + 1}-${Date.now().toString(36)}`;
    const prodRecord = {
      id: prodId,
      sellerId,
      title: item.title,
      description: item.description,
      basePrice: item.basePrice,
      categoryId: item.categoryId,
      status: ProductStatus.ACTIVE,
      createdAt: new Date(Date.now() - (7 - i) * 86400000),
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

      globalMemoryStore.logs.push({
        id: `log-${listingId}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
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

  const { saveStoreToDisk } = await import('./dal/memory');
  saveStoreToDisk();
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
