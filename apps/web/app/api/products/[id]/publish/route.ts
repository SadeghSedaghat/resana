import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL, ListingStatus, SyncJobType } from '@resana/db';
import { getChannelAdapter } from '@resana/adapters';
import { enqueueSyncJob, processSyncJob } from '@resana/worker';
import { ChannelType, publishRequestSchema } from '@resana/shared';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const dal = createScopedDAL(seller.id);
  const product = await dal.getProductById(params.id);

  if (!product) {
    return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const { channels } = publishRequestSchema.parse(body);

    const connectedAccounts = await dal.getChannelAccounts();
    const connectedChannels = new Set(
      connectedAccounts.filter((a) => a.status === 'CONNECTED').map((a) => a.channel)
    );

    const validationErrors: { channel: ChannelType; messageFa: string }[] = [];
    const validChannels: ChannelType[] = [];

    const productPayload = {
      id: product.id,
      title: product.title,
      description: product.description,
      basePrice: product.basePrice,
      categoryId: product.categoryId,
      images: product.images,
    };

    // 1. Channel-specific validation BEFORE enqueue
    for (const channel of channels) {
      if (!connectedChannels.has(channel)) {
        validationErrors.push({
          channel,
          messageFa: `کانال ${channel} به حساب شما متصل نیست. لطفاً ابتدا در صفحه «اتصال مارکت‌ها» آن را متصل کنید.`,
        });
        continue;
      }

      const adapter = getChannelAdapter(channel);
      const validation = adapter.validate(productPayload);

      if (!validation.valid) {
        for (const err of validation.errors) {
          validationErrors.push({
            channel,
            messageFa: err.messageFa,
          });
        }
      } else {
        validChannels.push(channel);
      }
    }

    if (validChannels.length === 0) {
      console.warn(`[Publish Validation Warning] No channels passed validation for product ${product.id}:`, validationErrors.map((v) => `${v.channel}: ${v.messageFa}`).join(' | '));
      return NextResponse.json(
        {
          success: false,
          error: 'اعتبارسنجی انتشار ناموفق بود.',
          validationErrors,
        },
        { status: 400 }
      );
    }

    // 2. Enqueue valid channels
    const results = [];

    for (const channel of validChannels) {
      // Upsert listing to QUEUED
      const listing = await dal.upsertListing(product.id, channel, {
        status: ListingStatus.QUEUED,
        lastError: null,
        rejectionReason: null,
      });

      const idempotencyKey = `create-${listing.id}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

      await dal.createSyncJob(
        listing.id,
        SyncJobType.CREATE,
        productPayload,
        idempotencyKey
      );

      const jobData = {
        sellerId: seller.id,
        listingId: listing.id,
        productId: product.id,
        channel,
        type: 'CREATE' as const,
        payload: productPayload,
        idempotencyKey,
      };

      // Enqueue to BullMQ
      await enqueueSyncJob(jobData);

      // Trigger async processing immediately for fast reactive UI feedback
      processSyncJob(jobData).catch((err) => {
        // Handled inside processSyncJob (recorded in DB and logs)
      });

      results.push({
        channel,
        listingId: listing.id,
        status: 'QUEUED',
      });
    }

    return NextResponse.json({
      success: true,
      message: `محصول با موفقیت برای انتشار در ${validChannels.length} مارکت‌پلیس در صف قرار گرفت.`,
      enqueued: results,
      skippedErrors: validationErrors,
    });
  } catch (err: any) {
    if (err.errors) {
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: err.message || 'خطا در انتشار محصول' }, { status: 500 });
  }
}
