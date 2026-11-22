import { NextResponse } from 'next/server';
import { getCurrentSeller } from '@/lib/session';
import { createScopedDAL, ListingStatus } from '@resana/db';
import { mockMarketplaceStore } from '@resana/adapters';

export async function GET() {
  const seller = await getCurrentSeller();
  if (!seller) {
    return NextResponse.json({ error: 'احراز هویت الزامی است.' }, { status: 401 });
  }

  try {
    const dal = createScopedDAL(seller.id);
    const listings = await dal.getAllListings();

    // Check if any PENDING_REVIEW listings have transitioned in mock store
    for (const item of listings) {
      if (item.status === 'PENDING_REVIEW' && item.channelListingId) {
        const mockListing = mockMarketplaceStore.getListing(item.channelListingId);
        if (mockListing && mockListing.status !== item.status) {
          await dal.upsertListing(item.productId, item.channel, {
            status: mockListing.status as ListingStatus,
            lastSyncedAt: new Date(),
            rejectionReason: mockListing.rejectionReason || null,
          });
          item.status = mockListing.status as ListingStatus;
          item.rejectionReason = mockListing.rejectionReason || null;
        }
      }
    }

    return NextResponse.json({ listings });
  } catch (err: any) {
    console.error(`[Server Error] GET /api/sync failed:`, err.message || err);
    return NextResponse.json({ error: 'Failed to retrieve sync listings', details: err.message }, { status: 500 });
  }
}
