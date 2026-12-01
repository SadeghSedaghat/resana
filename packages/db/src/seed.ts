import { prisma } from './client';
import { hashPassword } from './auth';
import { encryptCredentials, CATEGORIES, ALL_PERMISSIONS, ROLE_PERMISSIONS } from '@resana/shared';
import { globalMemoryStore, autoSeedDefaultData, saveStoreToDisk } from './dal/memory';
import {
  ChannelType,
  ProductStatus,
  ListingStatus,
  LogLevel,
  RoleName,
} from '@prisma/client';
import { DEMO_SELLER, DEMO_ACCOUNTS, SEED_PRODUCTS, SEED_ORDERS } from './seed-data';

export { DEMO_SELLER, DEMO_ACCOUNTS, SEED_PRODUCTS, SEED_ORDERS };

export async function seedMemory() {
  globalMemoryStore.products.clear();
  globalMemoryStore.images.clear();
  globalMemoryStore.attributes.clear();
  globalMemoryStore.listings.clear();
  globalMemoryStore.accounts.clear();
  globalMemoryStore.jobs.clear();
  globalMemoryStore.logs = [];
  globalMemoryStore.orders.clear();
  globalMemoryStore.customers.clear();
  globalMemoryStore.activityLogs = [];
  globalMemoryStore.importJobs.clear();
  globalMemoryStore.aiGenerations.clear();
  autoSeedDefaultData();
  console.log('✅ In-memory data seeded successfully.');
}

export async function clearMemoryData() {
  const { loadStoreFromDisk } = await import('./dal/memory');
  loadStoreFromDisk();
  globalMemoryStore.products.clear();
  globalMemoryStore.images.clear();
  globalMemoryStore.attributes.clear();
  globalMemoryStore.listings.clear();
  globalMemoryStore.accounts.clear();
  globalMemoryStore.jobs.clear();
  globalMemoryStore.logs = [];
  globalMemoryStore.orders.clear();
  globalMemoryStore.customers.clear();
  globalMemoryStore.activityLogs = [];
  globalMemoryStore.importJobs.clear();
  globalMemoryStore.aiGenerations.clear();
  saveStoreToDisk();
  console.log('🧹 Default seed data cleared (users & organizations preserved).');
}

export async function clearPrismaData() {
  await prisma.$transaction([
    prisma.aIContentGeneration.deleteMany(),
    prisma.importJob.deleteMany(),
    prisma.activityLog.deleteMany(),
    prisma.syncLog.deleteMany(),
    prisma.syncJob.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.marketplaceProductMapping.deleteMany(),
    prisma.marketplaceConnection.deleteMany(),
    prisma.productAttribute.deleteMany(),
    prisma.productImage.deleteMany(),
    prisma.product.deleteMany(),
  ]);
  console.log('🧹 PostgreSQL default data cleared (users & organizations preserved).');
}

export async function seedDemoForSeller(organizationId: string) {
  const { MemoryScopedDAL } = await import('./dal/memory');
  const dal = new MemoryScopedDAL(organizationId);

  for (const channel of [ChannelType.BASALAM]) {
    await dal.connectChannel(channel, { apiKey: `mock-key-${channel}`, mode: 'DEMO' });
  }

  for (let i = 0; i < SEED_PRODUCTS.length; i++) {
    const item = SEED_PRODUCTS[i];
    const uniqueSku = `${item.sku}-${organizationId.slice(-4).toUpperCase()}`;
    const existing = await dal.getProductBySku(uniqueSku);
    if (existing) continue;

    const prod = await dal.createProduct({
      sku: uniqueSku,
      title: item.title,
      description: item.description,
      basePrice: item.basePrice,
      originalPrice: item.originalPrice,
      inventoryQuantity: item.inventoryQuantity,
      categoryId: item.categoryId,
      status: item.status,
      attributes: item.attributes,
      images: item.images,
    });

    for (const listing of item.listings) {
      const statusStr = String(listing.status);
      const lAny = listing as any;
      const dbListing = await dal.upsertListing(prod.id, listing.channel, {
        channelListingId: listing.channelListingId || undefined,
        status: listing.status,
        externalPrice: item.basePrice,
        lastSyncedAt: listing.lastSyncedAt,
        lastError: lAny.lastError || null,
        rejectionReason: lAny.rejectionReason || null,
        expiresAt: null,
      });

      await dal.addSyncLog(
        dbListing.id,
        statusStr === 'REJECTED' || statusStr === 'FAILED'
          ? LogLevel.ERROR
          : LogLevel.INFO,
        statusStr === 'LIVE'
          ? `محصول با موفقیت در باسلام منتشر شد.`
          : statusStr === 'PENDING_REVIEW'
          ? `محصول برای بازبینی در باسلام ارسال شد.`
          : lAny.rejectionReason || lAny.lastError || `وضعیت: ${statusStr}`,
        { price: item.basePrice }
      );
    }
  }

  saveStoreToDisk();
}

export async function seedPrisma() {
  console.log('🌱 Seeding PostgreSQL database via Prisma...');

  // Seed Categories
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: { nameFa: cat.nameFa, slug: cat.slug },
      create: { id: cat.id, slug: cat.slug, nameFa: cat.nameFa, nameEn: cat.slug },
    });
  }

  // Seed Permissions & Roles
  for (const code of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, description: code },
    });
  }

  for (const roleName of [RoleName.OWNER, RoleName.ADMIN, RoleName.OPERATOR, RoleName.VIEWER]) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: roleName },
    });
    for (const permCode of ROLE_PERMISSIONS[roleName]) {
      const perm = await prisma.permission.findUnique({ where: { code: permCode } });
      if (perm) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }

  const passwordHash = await hashPassword(DEMO_SELLER.password);
  const org = await prisma.organization.upsert({
    where: { slug: 'rasana-electronics' },
    update: { name: DEMO_SELLER.storeName },
    create: {
      id: 'seller-demo-uuid-1',
      name: DEMO_SELLER.storeName,
      slug: 'rasana-electronics',
    },
  });

  const user = await prisma.user.upsert({
    where: { email: DEMO_SELLER.email },
    update: { passwordHash, name: DEMO_SELLER.name },
    create: {
      id: DEMO_ACCOUNTS.OWNER.id,
      email: DEMO_SELLER.email,
      passwordHash,
      name: DEMO_SELLER.name,
    },
  });

  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { name: RoleName.OWNER } });
  await prisma.organizationMember.upsert({
    where: { userId_organizationId: { userId: user.id, organizationId: org.id } },
    update: { roleId: ownerRole.id },
    create: { userId: user.id, organizationId: org.id, roleId: ownerRole.id },
  });

  for (const channel of [ChannelType.DIGIKALA, ChannelType.BASALAM, ChannelType.DIVAR, ChannelType.MANUAL]) {
    await prisma.marketplaceConnection.upsert({
      where: { organizationId_provider: { organizationId: org.id, provider: channel } },
      update: {
        status: 'CONNECTED',
        encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-key-${channel}` })),
      },
      create: {
        organizationId: org.id,
        provider: channel,
        status: 'CONNECTED',
        encryptedCredentials: encryptCredentials(JSON.stringify({ apiKey: `mock-key-${channel}` })),
      },
    });
  }

  for (const item of SEED_PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { organizationId_sku: { organizationId: org.id, sku: item.sku } },
      update: {
        title: item.title,
        description: item.description,
        price: item.basePrice,
        originalPrice: item.originalPrice ?? null,
        inventoryQuantity: item.inventoryQuantity,
        categoryId: item.categoryId,
        status: item.status || ProductStatus.ACTIVE,
      },
      create: {
        organizationId: org.id,
        sku: item.sku,
        title: item.title,
        description: item.description,
        price: item.basePrice,
        originalPrice: item.originalPrice ?? null,
        inventoryQuantity: item.inventoryQuantity,
        categoryId: item.categoryId,
        status: item.status || ProductStatus.ACTIVE,
        images: { create: item.images },
        attributes: { create: item.attributes || [] },
      },
    });

    for (const listing of item.listings) {
      await prisma.marketplaceProductMapping.upsert({
        where: { productId_provider: { productId: product.id, provider: listing.channel } },
        update: {
          externalId: listing.channelListingId,
          status: listing.status,
          lastSyncedAt: listing.lastSyncedAt,
          lastError: (listing as any).lastError || null,
          rejectionReason: (listing as any).rejectionReason || null,
        },
        create: {
          productId: product.id,
          provider: listing.channel,
          externalId: listing.channelListingId,
          status: listing.status,
          lastSyncedAt: listing.lastSyncedAt,
          lastError: (listing as any).lastError || null,
          rejectionReason: (listing as any).rejectionReason || null,
        },
      });
    }
  }

  console.log(`✅ Seed finished: Demo account ready (${DEMO_SELLER.email})`);
}

async function main() {
  const isClear = process.argv.includes('--clear');
  if (isClear) {
    if (process.env.DATABASE_DRIVER === 'prisma' && process.env.DATABASE_URL) {
      try {
        await clearPrismaData();
        return;
      } catch (err: any) {
        console.warn('PostgreSQL database not reachable, clearing memory store:', err.message);
      }
    }
    await clearMemoryData();
    return;
  }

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
