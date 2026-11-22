import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL, ListingStatus, SyncJobType } from '@resana/db';
import { updateProductSchema } from '@resana/shared';
import { enqueueSyncJob } from '@resana/worker';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const dal = createScopedDAL(seller.id);
  const product = await dal.getProductById(params.id);

  if (!product) {
    return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
  }

  return NextResponse.json({ product });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validatedData = updateProductSchema.parse(body);

    const dal = createScopedDAL(seller.id);
    const existing = await dal.getProductById(params.id);
    if (!existing) {
      return NextResponse.json({ error: 'محصول یافت نشد.' }, { status: 404 });
    }

    const priceChanged = validatedData.basePrice !== undefined && validatedData.basePrice !== existing.basePrice;
    const contentChanged =
      (validatedData.title !== undefined && validatedData.title !== existing.title) ||
      (validatedData.description !== undefined && validatedData.description !== existing.description) ||
      validatedData.images !== undefined;

    const updated = await dal.updateProduct(params.id, validatedData);

    // Auto-enqueue UPDATE / PRICE sync jobs for already-published or live channels
    const listings = await dal.getListingsForProduct(params.id);
    const activeListings = listings.filter(
      (l) => l.status === ListingStatus.LIVE || l.status === ListingStatus.PENDING_REVIEW
    );

    const enqueuedJobs: string[] = [];

    for (const listing of activeListings) {
      if (priceChanged && !contentChanged) {
        // Enqueue PRICE job
        const idempotencyKey = `price-${listing.id}-${updated.basePrice}-${Date.now()}`;
        const job = await dal.createSyncJob(
          listing.id,
          SyncJobType.PRICE,
          { price: updated.basePrice },
          idempotencyKey
        );

        await enqueueSyncJob({
          sellerId: seller.id,
          listingId: listing.id,
          productId: updated.id,
          channel: listing.channel,
          type: 'PRICE',
          payload: { price: updated.basePrice },
          idempotencyKey,
        });

        enqueuedJobs.push(`${listing.channel}:PRICE`);
      } else if (contentChanged) {
        // Enqueue UPDATE job
        const idempotencyKey = `update-${listing.id}-${crypto.randomBytes(6).toString('hex')}`;
        const job = await dal.createSyncJob(
          listing.id,
          SyncJobType.UPDATE,
          {
            title: updated.title,
            description: updated.description,
            basePrice: updated.basePrice,
            images: updated.images,
          },
          idempotencyKey
        );

        await enqueueSyncJob({
          sellerId: seller.id,
          listingId: listing.id,
          productId: updated.id,
          channel: listing.channel,
          type: 'UPDATE',
          payload: {
            title: updated.title,
            description: updated.description,
            basePrice: updated.basePrice,
            images: updated.images,
          },
          idempotencyKey,
        });

        enqueuedJobs.push(`${listing.channel}:UPDATE`);
      }
    }

    return NextResponse.json({
      success: true,
      product: updated,
      enqueuedJobs,
      message: enqueuedJobs.length > 0 ? 'تغییرات ثبت و همگام‌سازی خودکار در کانال‌ها آغاز شد.' : 'تغییرات با موفقیت ذخیره شد.',
    });
  } catch (err: any) {
    if (err.errors) {
      console.error(`[Validation Error] PUT /api/products/${params.id} failed:`, err.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(' | '));
      return NextResponse.json(
        { error: 'خطای اعتبارسنجی ورودی', details: err.errors.map((e: any) => e.message) },
        { status: 400 }
      );
    }
    console.error(`[Server Error] PUT /api/products/${params.id} failed:`, err.message || err);
    return NextResponse.json({ error: err.message || 'خطا در ویرایش محصول' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  const dal = createScopedDAL(seller.id);
  await dal.deleteProduct(params.id);

  return NextResponse.json({ success: true, message: 'محصول با موفقیت حذف شد.' });
}
